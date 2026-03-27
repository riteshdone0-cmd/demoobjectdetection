from __future__ import annotations

import base64
import io
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, List

import requests
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent
MODEL_ENV = os.getenv('YOLO_MODEL_PATH')
GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')


def load_env_values() -> dict[str, str]:
    values: dict[str, str] = {}
    candidates = [Path.cwd() / '.env', BASE_DIR / '.env']
    parser = re.compile(r'^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$')

    for path in candidates:
        if not path.exists():
            continue
        for line in path.read_text(encoding='utf-8', errors='ignore').splitlines():
            raw = line.strip()
            if not raw or raw.startswith('#'):
                continue
            match = parser.match(raw)
            if not match:
                continue
            key, value = match.group(1), match.group(2).strip().strip('"').strip("'")
            values[key] = value
    return values


ENV_VALUES = load_env_values()


def get_env_value(name: str, default: str | None = None) -> str | None:
    return os.getenv(name) or ENV_VALUES.get(name) or default


def resolve_model_path() -> Path | None:
    candidates: list[Path] = []

    if MODEL_ENV:
        candidates.append(Path(MODEL_ENV))

    # Auto-pick the most recently trained model if present.
    train_roots = [
        BASE_DIR / 'runs' / 'train',
        Path.cwd() / 'server' / 'runs' / 'train',
        Path.cwd() / 'runs' / 'train',
    ]
    train_candidates: list[Path] = []
    for root in train_roots:
        if root.exists():
            train_candidates.extend(root.glob('**/weights/best.pt'))

    train_candidates = [path for path in train_candidates if path.exists()]
    train_candidates.sort(key=lambda path: path.stat().st_mtime, reverse=True)
    candidates.extend(train_candidates)

    candidates.extend(
        [
            BASE_DIR / 'models' / 'best.pt',
            BASE_DIR / 'best.pt',
            Path.cwd() / 'models' / 'best.pt',
            Path.cwd() / 'best.pt',
        ]
    )

    for candidate in candidates:
        if candidate.exists():
            return candidate

    return None


class WeatherRequest(BaseModel):
    location: str = 'Pune, Maharashtra'
    lat: float | None = None
    lon: float | None = None


class SuggestionRequest(BaseModel):
    location: str
    findings: list[dict[str, Any]]
    score: dict[str, Any]
    weatherAlerts: list[str]
    language: str = 'en'


def resolve_output_language(language: str) -> str:
    code = (language or 'en').strip().lower()
    mapping = {
        'en': 'English',
        'hi': 'Hindi',
        'mr': 'Marathi',
        'ur': 'Urdu',
    }
    return mapping.get(code, 'English')


class ChatMessage(BaseModel):
    role: str
    text: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]


class GeminiChatResult(BaseModel):
    reply: str
    source: str
    model: str | None = None
    error: str | None = None
    chart: dict[str, Any] | None = None
    image: dict[str, Any] | None = None


class FarmIssue(BaseModel):
    severity: str
    title: str
    recommendation: str


class FarmComponentSummary(BaseModel):
    chickens: int
    fans: int
    bulbs: int
    feeders: int
    water_systems: int
    ventilation_structures: int
    waste_areas: int


class FarmScore(BaseModel):
    overall: int
    cleanliness: int
    spacing: int
    lighting: int
    ventilation: int


class FarmImageAssessment(BaseModel):
    imageIndex: int
    position: str
    filename: str
    isFarmLike: bool
    components: FarmComponentSummary


class FarmAnalysisResponse(BaseModel):
    imageCount: int
    farmLikeImages: int
    score: FarmScore
    assessments: list[FarmImageAssessment]
    issues: list[FarmIssue]
    recommendations: list[str]
    summaryParagraph: str


class FarmFeedbackRequest(BaseModel):
    imageCount: int
    note: str | None = None
    flaggedIssues: list[str] = []
    expectedComponents: dict[str, int] = {}
    predictedScore: dict[str, int] = {}


app = FastAPI(title='PashuMitra YOLOv8 API', version='1.1.0')
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

model: YOLO | None = None
loaded_model_path: str | None = None
fallback_model: YOLO | None = None
loaded_fallback_model_path: str | None = None

POULTRY_KEYWORDS = (
    'hen',
    'chicken',
    'broiler',
    'layer',
    'poultry',
    'bird',
    'chick',
    'rooster',
    'cock',
    'pullet',
    'cockerel',
)


def build_contextual_suggestion_fallback(payload: SuggestionRequest) -> list[str]:
    suggestions: list[str] = []
    seen: set[str] = set()

    def add(line: str) -> None:
        key = line.lower().strip()
        if not key or key in seen:
            return
        seen.add(key)
        suggestions.append(line)

    for finding in payload.findings[:20]:
        zone = str(finding.get('zone', 'Overall')).strip() or 'Overall'
        issue = str(finding.get('issue', '')).strip()
        action = str(finding.get('action', '')).strip()
        severity = str(finding.get('severity', 'Medium')).strip() or 'Medium'
        issue_l = issue.lower()

        if 'waste' in issue_l or 'litter' in issue_l:
            add(f'[{severity}] [{zone}] Waste risk - {action or "Clean litter and remove waste immediately."}')
        elif 'airflow' in issue_l or 'ventilation' in issue_l or 'fan' in issue_l:
            add(f'[{severity}] [{zone}] Ventilation risk - {action or "Increase airflow with fans and open vents."}')
        elif 'lighting' in issue_l or 'dark' in issue_l:
            add(f'[{severity}] [{zone}] Lighting risk - {action or "Improve light coverage in this zone."}')
        elif 'overcrowd' in issue_l or 'density' in issue_l:
            add(f'[{severity}] [{zone}] Density risk - {action or "Reduce birds or add feeder capacity."}')
        elif action:
            add(f'[{severity}] [{zone}] {issue or "Farm issue"} - {action}')

    weather_text = ' '.join(alert.lower() for alert in payload.weatherAlerts)
    if 'high temperature' in weather_text:
        add('[Immediate] [Overall] Heat stress alert - Turn ON fans and reduce shed heat.')
    if 'humidity is high' in weather_text or 'humidity high' in weather_text:
        add('[Immediate] [Overall] Humidity alert - Improve ventilation and keep litter dry.')
    if 'air movement is weak' in weather_text:
        add('[Today] [Overall] Weak airflow alert - Keep side vents open and run circulation fans.')

    overall = int(payload.score.get('overall', 0)) if isinstance(payload.score.get('overall', 0), int | float) else 0
    if not suggestions and overall > 0:
        add('[Today] [Overall] No critical issue - Continue hygiene checks and re-scan after routine cleaning.')
    if not suggestions:
        add('[Immediate] [Overall] Poultry farm not confirmed - Upload clearer poultry shed images from 4-5 angles.')

    return suggestions[:10]


def get_model() -> YOLO:
    global model
    global loaded_model_path
    if model is None:
        model_path = resolve_model_path()
        if model_path is None:
            checked = [
                str(BASE_DIR / 'models' / 'best.pt'),
                str(BASE_DIR / 'best.pt'),
                str(Path.cwd() / 'models' / 'best.pt'),
                str(Path.cwd() / 'best.pt'),
            ]
            if MODEL_ENV:
                checked.insert(0, MODEL_ENV)
            raise HTTPException(
                status_code=500,
                detail=(
                    'Custom YOLO model not found. '
                    f'Provide trained weights at server/models/best.pt or set YOLO_MODEL_PATH. Checked: {", ".join(checked)}'
                ),
            )

        loaded_model_path = str(model_path)
        model = YOLO(str(model_path))
    return model


def resolve_fallback_model_path() -> Path | None:
    candidates = [
        Path.cwd() / 'yolov8n.pt',
        BASE_DIR / 'yolov8n.pt',
    ]
    for candidate in candidates:
        if candidate.exists():
            return candidate
    return None


def get_fallback_model() -> YOLO | None:
    global fallback_model
    global loaded_fallback_model_path
    if fallback_model is not None:
        return fallback_model

    fallback_path = resolve_fallback_model_path()
    try:
        if fallback_path is not None:
            loaded_fallback_model_path = str(fallback_path)
            fallback_model = YOLO(str(fallback_path))
        else:
            # Try Ultralytics default fallback (will auto-resolve local cache/download).
            loaded_fallback_model_path = 'yolov8n.pt'
            fallback_model = YOLO('yolov8n.pt')
        return fallback_model
    except Exception:
        return None


def looks_like_poultry_class(name: str) -> bool:
    normalized = name.lower().replace('-', '_').replace(' ', '_')
    return any(keyword in normalized for keyword in POULTRY_KEYWORDS)


def _normalize_label(name: str) -> str:
    return name.lower().replace('-', '_').replace(' ', '_')


def _count_components(detections: list[dict[str, Any]]) -> FarmComponentSummary:
    chickens = 0
    fans = 0
    bulbs = 0
    feeders = 0
    water_systems = 0
    vents = 0
    waste_areas = 0

    for detection in detections:
        label = _normalize_label(str(detection.get('className', '')))
        conf = float(detection.get('confidence', 0.0))
        if conf < 0.05:
            continue
        if looks_like_poultry_class(label):
            chickens += 1
        if any(token in label for token in ('fan', 'exhaust')):
            fans += 1
            vents += 1
        if any(token in label for token in ('vent', 'window', 'inlet', 'airflow')):
            vents += 1
        if any(token in label for token in ('bulb', 'lamp', 'light', 'led', 'lighting')):
            bulbs += 1
        if any(token in label for token in ('feeder', 'feed_tray', 'feed_pan', 'feedline', 'feeding_trough')):
            feeders += 1
        if any(token in label for token in ('drinker', 'water', 'nipple', 'bell_drinker', 'tank', 'pipe')):
            water_systems += 1
        if any(token in label for token in ('waste', 'litter', 'manure', 'dirty', 'garbage')):
            waste_areas += 1

    return FarmComponentSummary(
        chickens=chickens,
        fans=fans,
        bulbs=bulbs,
        feeders=feeders,
        water_systems=water_systems,
        ventilation_structures=vents,
        waste_areas=waste_areas,
    )


def _is_farm_like(components: FarmComponentSummary) -> bool:
    context = components.feeders + components.water_systems + components.ventilation_structures + components.bulbs
    if components.chickens > 0:
        return True
    return context >= 2


def _clamp_score(value: float) -> int:
    return int(max(0, min(100, round(value))))


def _build_farm_analysis(results: list[dict[str, Any]]) -> FarmAnalysisResponse:
    assessments: list[FarmImageAssessment] = []
    aggregate = FarmComponentSummary(
        chickens=0,
        fans=0,
        bulbs=0,
        feeders=0,
        water_systems=0,
        ventilation_structures=0,
        waste_areas=0,
    )

    farm_like_images = 0
    for index, result in enumerate(results, start=1):
        components = _count_components(result.get('detections', []))
        is_farm = _is_farm_like(components)
        if is_farm:
            farm_like_images += 1

        assessments.append(
            FarmImageAssessment(
                imageIndex=index,
                position=str(result.get('position', f'image-{index}')),
                filename=str(result.get('filename', f'upload-{index}.jpg')),
                isFarmLike=is_farm,
                components=components,
            )
        )

        aggregate.chickens += components.chickens
        aggregate.fans += components.fans
        aggregate.bulbs += components.bulbs
        aggregate.feeders += components.feeders
        aggregate.water_systems += components.water_systems
        aggregate.ventilation_structures += components.ventilation_structures
        aggregate.waste_areas += components.waste_areas

    if farm_like_images == 0:
        score = FarmScore(overall=0, cleanliness=0, spacing=0, lighting=0, ventilation=0)
        paragraph = (
            'Uploaded images do not appear to be poultry-farm scenes. '
            'Please upload clearer farm photos showing birds, feeders, water systems, lights, and ventilation areas.'
        )
        return FarmAnalysisResponse(
            imageCount=len(results),
            farmLikeImages=0,
            score=score,
            assessments=assessments,
            issues=[
                FarmIssue(
                    severity='high',
                    title='Farm scene not confirmed',
                    recommendation='Retake images from farm angles with visible birds and key infrastructure.',
                )
            ],
            recommendations=['Retake and upload clear poultry farm images from multiple angles.'],
            summaryParagraph=paragraph,
        )

    cleanliness = _clamp_score(100 - aggregate.waste_areas * 14)
    ventilation = _clamp_score(100 if aggregate.ventilation_structures > 0 else 55)
    lighting = _clamp_score(100 if aggregate.bulbs > 0 else 60)

    expected_capacity = max(1, (aggregate.feeders + aggregate.water_systems + 1) * 35)
    spacing_penalty = max(0, aggregate.chickens - expected_capacity) * 1.6
    spacing = _clamp_score(100 - spacing_penalty)

    overall = _clamp_score(
        cleanliness * 0.30
        + spacing * 0.25
        + lighting * 0.20
        + ventilation * 0.25
    )
    score = FarmScore(
        overall=overall,
        cleanliness=cleanliness,
        spacing=spacing,
        lighting=lighting,
        ventilation=ventilation,
    )

    issues: list[FarmIssue] = []
    recommendations: list[str] = []
    seen: set[str] = set()

    def add_issue(severity: str, title: str, recommendation: str) -> None:
        key = recommendation.lower().strip()
        if key in seen:
            return
        seen.add(key)
        issues.append(FarmIssue(severity=severity, title=title, recommendation=recommendation))
        recommendations.append(recommendation)

    if aggregate.ventilation_structures == 0 and aggregate.chickens > 0:
        add_issue('high', 'Ventilation gap', 'Add ventilation fans to improve airflow.')
    if aggregate.bulbs == 0 and aggregate.chickens > 0:
        add_issue('medium', 'Lighting gap', 'Install proper lighting for optimal growth conditions.')
    if aggregate.feeders == 0 and aggregate.chickens > 0:
        add_issue('high', 'Feeder gap', 'Add enough feeders to reduce feeding competition.')
    if aggregate.water_systems == 0 and aggregate.chickens > 0:
        add_issue('high', 'Water system gap', 'Install clean drinker lines or water systems for birds.')
    if aggregate.waste_areas > 0:
        add_issue('high', 'Cleanliness issue', 'Clean litter and remove waste to reduce disease risk.')
    if spacing < 70:
        add_issue('medium', 'Spacing issue', 'Reduce bird crowding or improve farm space arrangement.')

    if not recommendations:
        recommendations.append('Farm setup looks stable. Continue daily monitoring of hygiene and airflow.')

    paragraph = (
        f'Across {len(results)} image(s), the system detected {aggregate.chickens} bird signal(s), '
        f'{aggregate.feeders} feeder signal(s), {aggregate.water_systems} water-system signal(s), '
        f'{aggregate.bulbs} lighting signal(s), and {aggregate.ventilation_structures} ventilation signal(s). '
        f'Farm health score is {overall}/100 (Cleanliness {cleanliness}, Spacing {spacing}, Lighting {lighting}, '
        f'Ventilation {ventilation}). '
        + ' '.join(recommendations[:3])
    )

    return FarmAnalysisResponse(
        imageCount=len(results),
        farmLikeImages=farm_like_images,
        score=score,
        assessments=assessments,
        issues=issues[:8],
        recommendations=recommendations[:8],
        summaryParagraph=paragraph,
    )


def fetch_weather_snapshot(payload: WeatherRequest) -> dict[str, Any]:
    weather_api_key = get_env_value('WEATHER_API_KEY')
    timeout = 15

    if weather_api_key:
        try:
            params: dict[str, Any] = {
                'appid': weather_api_key,
                'units': 'metric',
            }
            if payload.lat is not None and payload.lon is not None:
                params.update({'lat': payload.lat, 'lon': payload.lon})
            else:
                params['q'] = payload.location

            response = requests.get(
                'https://api.openweathermap.org/data/2.5/weather',
                params=params,
                timeout=timeout,
            )
            response.raise_for_status()
            data = response.json()
            return {
                'source': 'openweathermap',
                'location': payload.location,
                'temperatureC': float(data['main']['temp']),
                'humidity': float(data['main']['humidity']),
                'windKph': float(data['wind']['speed']) * 3.6,
                'condition': str(data['weather'][0]['main']),
            }
        except requests.RequestException:
            # If provided key is invalid/unavailable, fallback to open-meteo
            pass

    lat = payload.lat
    lon = payload.lon
    if lat is None or lon is None:
        queries = [payload.location]
        if ',' in payload.location:
            queries.append(payload.location.split(',')[0].strip())
        queries.append(payload.location.replace(',', ' '))

        place = None
        for query in queries:
            geo = requests.get(
                'https://geocoding-api.open-meteo.com/v1/search',
                params={'name': query, 'count': 1},
                timeout=timeout,
            )
            geo.raise_for_status()
            geo_data = geo.json()
            if geo_data.get('results'):
                place = geo_data['results'][0]
                break

        if place is None:
            # Graceful fallback so UI can continue with suggestions.
            return {
                'source': 'fallback',
                'location': payload.location,
                'temperatureC': 30.0,
                'humidity': 60.0,
                'windKph': 8.0,
                'condition': 'unknown',
            }

        lat = float(place['latitude'])
        lon = float(place['longitude'])

    weather = requests.get(
        'https://api.open-meteo.com/v1/forecast',
        params={
            'latitude': lat,
            'longitude': lon,
            'current': 'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code',
        },
        timeout=timeout,
    )
    weather.raise_for_status()
    weather_data = weather.json().get('current', {})

    return {
        'source': 'open-meteo',
        'location': payload.location,
        'temperatureC': float(weather_data.get('temperature_2m', 0.0)),
        'humidity': float(weather_data.get('relative_humidity_2m', 0.0)),
        'windKph': float(weather_data.get('wind_speed_10m', 0.0)),
        'condition': f"code-{weather_data.get('weather_code', 'na')}",
    }


def generate_weather_alerts(snapshot: dict[str, Any]) -> list[str]:
    alerts: list[str] = []

    temp = float(snapshot.get('temperatureC', 0.0))
    humidity = float(snapshot.get('humidity', 0.0))
    wind = float(snapshot.get('windKph', 0.0))

    if temp >= 34:
        alerts.append('High temperature detected')
        alerts.append('Turn ON fans to reduce heat')
    elif temp <= 16:
        alerts.append('Low temperature detected. Reduce ventilation opening and increase warm-light support.')

    if humidity >= 80:
        alerts.append('Humidity is high')
        alerts.append('Improve ventilation')

    if wind <= 4:
        alerts.append('Air movement is weak. Keep side vents open and run circulation fans in cycles.')

    if not alerts:
        alerts.append('Weather risk is currently moderate. Continue routine biosecurity monitoring.')

    return alerts


def generate_gemini_suggestions(payload: SuggestionRequest) -> list[str]:
    fallback = build_contextual_suggestion_fallback(payload)

    if not get_env_value('GEMINI_API_KEY'):
        return fallback

    output_language = resolve_output_language(payload.language)
    prompt = (
        'You are a senior poultry farm advisor for Indian farmers. '
        'Use findings, score and weather alerts to produce practical actions in very simple language.\n'
        'Return strict JSON only with schema:\n'
        '{"suggestions":[{"priority":"Immediate|Today|This Week","zone":"Front|Left|Right|Top|Back|Overall",'
        '"action":"...","why":"..."}]}\n'
        'Rules: 1) Return only 4 to 6 suggestions, 2) no duplicate actions, '
        '3) each line must reference a specific zone, 4) keep action under 12 words, '
        '5) keep why under 14 words in simple farmer language.\n\n'
        'Important: Keep "priority" and "zone" values exactly in English from allowed values. '
        f'But write "action" and "why" in {output_language}.\n\n'
        f'Location: {payload.location}\n'
        f'Findings: {payload.findings}\n'
        f'Score: {payload.score}\n'
        f'Weather alerts: {payload.weatherAlerts}\n'
    )

    return generate_gemini_suggestions_from_parts([{'text': prompt}], fallback)


def _strip_code_fence(text: str) -> str:
    content = text.strip()
    if content.startswith('```'):
        content = re.sub(r'^```[a-zA-Z0-9_-]*\s*', '', content)
        content = re.sub(r'\s*```$', '', content)
    return content.strip()


def _format_suggestion_row(row: dict[str, Any]) -> str:
    priority = str(row.get('priority', 'Today')).strip() or 'Today'
    zone = str(row.get('zone', 'Overall')).strip() or 'Overall'
    action = str(row.get('action', '')).strip()
    why = str(row.get('why', '')).strip()
    if not action:
        return ''
    if why:
        return f'[{priority}] [{zone}] {action} | Why: {why}'
    return f'[{priority}] [{zone}] {action}'


def _parse_suggestions_text(text: str, fallback: list[str]) -> list[str]:
    clean = _strip_code_fence(text)
    if not clean:
        return fallback

    def parse_structured_json(raw: str) -> list[str]:
        output: list[str] = []
        seen: set[str] = set()

        def add(line: str) -> None:
            key = line.lower().strip()
            if not key or key in seen:
                return
            seen.add(key)
            output.append(line)

        parsed = json.loads(raw)
        rows = parsed.get('suggestions', []) if isinstance(parsed, dict) else parsed
        if not isinstance(rows, list):
            return []

        for row in rows[:12]:
            if not isinstance(row, dict):
                continue
            formatted = _format_suggestion_row(row)
            if formatted:
                add(formatted)
        return output[:10]

    output: list[str] = []
    seen: set[str] = set()

    def add(line: str) -> None:
        key = line.lower().strip()
        if not key or key in seen:
            return
        seen.add(key)
        output.append(line)

    # Try full JSON first.
    try:
        structured = parse_structured_json(clean)
        if structured:
            return structured
    except (json.JSONDecodeError, TypeError, ValueError):
        pass

    # Try extracting a JSON object/array substring when Gemini adds extra wrapper text.
    json_candidates: list[str] = []
    object_match = re.search(r'\{[\s\S]*\}', clean)
    array_match = re.search(r'\[[\s\S]*\]', clean)
    if object_match:
        json_candidates.append(object_match.group(0))
    if array_match:
        json_candidates.append(array_match.group(0))

    for candidate in json_candidates:
        try:
            structured = parse_structured_json(candidate)
            if structured:
                return structured
        except (json.JSONDecodeError, TypeError, ValueError):
            continue

    for raw_line in clean.splitlines():
        line = raw_line.strip().lstrip('-').strip()
        # Drop raw JSON tokens/fields from UI output.
        if not line:
            continue
        if re.fullmatch(r'[\[\]\{\},]+', line):
            continue
        if re.match(r'^"?\w+"?\s*:\s*', line):
            continue
        if line:
            add(line)

    return output[:10] if output else fallback


def _extract_risk_flags(payload: SuggestionRequest) -> dict[str, bool]:
    findings_text = ' '.join(
        f"{str(item.get('issue', ''))} {str(item.get('action', ''))}".lower() for item in payload.findings
    )
    weather_text = ' '.join(alert.lower() for alert in payload.weatherAlerts)
    overall = int(payload.score.get('overall', 0)) if isinstance(payload.score.get('overall', 0), int | float) else 0

    return {
        'poultry_confirmed': overall > 0,
        'ventilation': any(token in findings_text for token in ['airflow', 'ventilation', 'fan']) or any(
            token in weather_text for token in ['high temperature', 'humidity is high', 'air movement is weak']
        ),
        'lighting': any(token in findings_text for token in ['lighting', 'dark']),
        'waste': any(token in findings_text for token in ['waste', 'litter']),
        'density': any(token in findings_text for token in ['overcrowd', 'density', 'reduce hens']),
    }


def _ground_suggestions(payload: SuggestionRequest, suggestions: list[str], fallback: list[str]) -> list[str]:
    flags = _extract_risk_flags(payload)
    grounded: list[str] = []
    seen: set[str] = set()

    if not flags['poultry_confirmed']:
        return [fallback[0]] if fallback else []

    for line in suggestions:
        text = line.strip()
        if not text:
            continue
        low = text.lower()

        if any(token in low for token in ['fan', 'ventilation', 'airflow', 'vents']) and not flags['ventilation']:
            continue
        if any(token in low for token in ['light', 'lighting', 'dark']) and not flags['lighting']:
            continue
        if any(token in low for token in ['waste', 'litter', 'dirty']) and not flags['waste']:
            continue
        if any(token in low for token in ['overcrowd', 'reduce hens', 'density']) and not flags['density']:
            continue

        key = text.lower()
        if key in seen:
            continue
        seen.add(key)
        grounded.append(text)

    if grounded:
        return grounded[:10]
    return fallback if fallback else []


def generate_gemini_suggestions_from_parts(parts: list[dict[str, Any]], fallback: list[str]) -> list[str]:
    try:
        result = _call_gemini_generate_content(parts, timeout=35)
        return _parse_suggestions_text(result.reply, fallback)
    except HTTPException:
        return fallback
    except Exception:
        return fallback


def generate_gemini_suggestions_with_meta(parts: list[dict[str, Any]], fallback: list[str]) -> tuple[list[str], str, str | None, str | None]:
    try:
        result = _call_gemini_generate_content(parts, timeout=35)
        parsed = _parse_suggestions_text(result.reply, fallback)
        return parsed, 'gemini', result.model, None
    except HTTPException as exc:
        return fallback, 'fallback', None, str(exc.detail)
    except Exception as exc:
        return fallback, 'fallback', None, str(exc)


def _extract_gemini_text(data: dict[str, Any]) -> str:
    candidates = data.get('candidates', [])
    if not isinstance(candidates, list):
        return ''
    for candidate in candidates:
        if not isinstance(candidate, dict):
            continue
        content = candidate.get('content', {})
        if not isinstance(content, dict):
            continue
        parts = content.get('parts', [])
        if not isinstance(parts, list):
            continue
        text_chunks: list[str] = []
        for part in parts:
            if isinstance(part, dict) and isinstance(part.get('text'), str):
                text_chunks.append(part['text'].strip())
        text = ' '.join(chunk for chunk in text_chunks if chunk).strip()
        if text:
            return text
    return ''


def _normalize_model_name(name: str) -> str:
    clean = name.strip()
    return clean[len('models/') :] if clean.startswith('models/') else clean


def _list_available_gemini_models(api_key: str) -> list[str]:
    try:
        response = requests.get(
            'https://generativelanguage.googleapis.com/v1beta/models',
            params={'key': api_key},
            timeout=15,
        )
        response.raise_for_status()
    except requests.RequestException:
        return []

    data = response.json()
    models = data.get('models', [])
    if not isinstance(models, list):
        return []

    available: list[str] = []
    for item in models:
        if not isinstance(item, dict):
            continue
        methods = item.get('supportedGenerationMethods', [])
        if isinstance(methods, list) and 'generateContent' not in methods:
            continue
        raw_name = str(item.get('name', '')).strip()
        if not raw_name:
            continue
        normalized = _normalize_model_name(raw_name)
        if normalized:
            available.append(normalized)
    return available


def _ordered_model_candidates(api_key: str) -> list[str]:
    preferred = [
        get_env_value('GEMINI_MODEL', GEMINI_MODEL) or GEMINI_MODEL,
        GEMINI_MODEL,
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
        'gemini-2.5-pro',
        'gemini-2.0-flash',
        'gemini-2.0-flash-lite',
        'gemini-1.5-flash-latest',
        'gemini-1.5-flash',
    ]
    available = _list_available_gemini_models(api_key)
    available_set = set(available)

    ordered: list[str] = []
    seen: set[str] = set()

    for name in preferred:
        normalized = _normalize_model_name(name)
        if not normalized or normalized in seen:
            continue
        if available_set and normalized not in available_set:
            continue
        seen.add(normalized)
        ordered.append(normalized)

    for name in available:
        normalized = _normalize_model_name(name)
        if normalized in seen:
            continue
        seen.add(normalized)
        ordered.append(normalized)

    return ordered


def _call_gemini_generate_content(parts: list[dict[str, Any]], timeout: int = 25) -> GeminiChatResult:
    gemini_api_key = get_env_value('GEMINI_API_KEY')
    if not gemini_api_key:
        raise HTTPException(status_code=500, detail='GEMINI_API_KEY is not configured.')

    model_candidates = _ordered_model_candidates(gemini_api_key)
    if not model_candidates:
        model_candidates = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash-latest', 'gemini-1.5-flash']

    base_urls = [
        'https://generativelanguage.googleapis.com/v1beta',
        'https://generativelanguage.googleapis.com/v1',
    ]

    last_error = 'No Gemini model attempt succeeded.'
    for model_name in model_candidates:
        for base_url in base_urls:
            for attempt in ('header', 'query'):
                try:
                    kwargs: dict[str, Any] = {
                        'url': f'{base_url}/models/{model_name}:generateContent',
                        'headers': {'Content-Type': 'application/json'},
                        'json': {'contents': [{'parts': parts}]},
                        'timeout': timeout,
                    }
                    if attempt == 'header':
                        kwargs['headers']['x-goog-api-key'] = gemini_api_key
                    else:
                        kwargs['params'] = {'key': gemini_api_key}

                    response = requests.post(**kwargs)

                    if response.status_code in (401, 403):
                        raise HTTPException(
                            status_code=401,
                            detail='Gemini API key is invalid or does not have Generative Language API access.',
                        )
                    if response.status_code == 404:
                        last_error = f'Model not found: {model_name}'
                        continue

                    response.raise_for_status()
                    data = response.json()
                    text = _extract_gemini_text(data)
                    if text:
                        return GeminiChatResult(reply=text, source='gemini', model=model_name)
                    last_error = f'Empty Gemini response from model: {model_name}'
                except HTTPException:
                    raise
                except requests.RequestException as exc:
                    last_error = str(exc)
                    continue

    attempted = ', '.join(model_candidates[:8])
    raise HTTPException(
        status_code=502,
        detail=f'Gemini request failed. {last_error}. Tried models: {attempted}',
    )


def generate_gemini_chat_reply(payload: ChatRequest) -> GeminiChatResult:
    history = payload.messages[-12:]
    transcript_lines = []
    for msg in history:
        role = 'Farmer' if msg.role == 'user' else 'Assistant'
        transcript_lines.append(f'{role}: {msg.text}')

    last_user = ''
    for msg in reversed(history):
        if msg.role == 'user':
            last_user = msg.text.strip().lower()
            break

    graph_intent_keywords = (
        'graph',
        'chart',
        'trend',
        'line chart',
        'bar chart',
        'plot',
    )
    market_context_keywords = (
        'price',
        'sale',
        'sales',
        'market',
        'egg',
        'broiler',
        'layer',
        'pune',
        'month',
        'week',
        'rate',
    )
    question_intent_keywords = (
        'disease',
        'symptom',
        'treatment',
        'vaccine',
        'feed',
        'water',
        'biosecurity',
        'mortality',
        'hatch',
        'ventilation',
        'lighting',
        'hens are not eating',
    )
    has_graph_intent = any(token in last_user for token in graph_intent_keywords)
    has_market_context = any(token in last_user for token in market_context_keywords)
    has_question_intent = any(token in last_user for token in question_intent_keywords)
    wants_graph = has_graph_intent and has_market_context and not has_question_intent
    image_intent_keywords = (
        'image',
        'photo',
        'picture',
        'show me',
        'show',
        'pic',
        'images',
    )
    wants_image = any(token in last_user for token in image_intent_keywords) and not wants_graph

    def fetch_wikimedia_image(query: str) -> dict[str, Any] | None:
        try:
            response = requests.get(
                'https://commons.wikimedia.org/w/api.php',
                params={
                    'action': 'query',
                    'generator': 'search',
                    'gsrsearch': query,
                    'gsrlimit': 8,
                    'prop': 'imageinfo',
                    'iiprop': 'url',
                    'format': 'json',
                },
                timeout=12,
            )
            response.raise_for_status()
            pages = (response.json().get('query', {}) or {}).get('pages', {})
            if not isinstance(pages, dict):
                return None
            for page in pages.values():
                imageinfo = page.get('imageinfo', [])
                if not isinstance(imageinfo, list) or not imageinfo:
                    continue
                url = str(imageinfo[0].get('url', '')).strip()
                if not url:
                    continue
                lower = url.lower()
                if not (lower.endswith('.jpg') or lower.endswith('.jpeg') or lower.endswith('.png') or lower.endswith('.webp')):
                    continue
                return {
                    'url': url,
                    'title': str(page.get('title', 'Poultry reference image')).replace('File:', ''),
                    'source': 'Wikimedia Commons',
                }
        except requests.RequestException:
            return None
        return None

    if wants_graph:
        prompt = (
            'You are PashuMitra AI chatbot for Indian poultry farmers. '
            'User is asking for market trend chart/graph. '
            'Also provide a short direct answer before chart insight. '
            'Return STRICT JSON only with schema:\n'
            '{'
            '"reply":"short helpful response",'
            '"chart":{'
            '"title":"...",'
            '"type":"line|bar",'
            '"labels":["..."],'
            '"values":[1,2,3],'
            '"unit":"INR/kg|INR/egg|birds|eggs|%",'
            '"note":"If official data is unavailable, clearly say Estimated trend based on market pattern."'
            '}'
            '}\n'
            'Rules: 6-10 points, labels and values length must match, values numeric only. '
            'Use Pune context if asked. '
            'Do NOT claim real-time/current official data unless explicitly provided in conversation. '
            'Prefer wording: Estimated trend based on market pattern. '
            'Reply must be simple, farmer-friendly, and actionable in 2-4 short lines. '
            'Keep tone as PashuMitra farm advisor.\n\n'
            + '\n'.join(transcript_lines)
            + '\nAssistant JSON:'
        )
        raw = _call_gemini_generate_content([{'text': prompt}], timeout=30)
        content = _strip_code_fence(raw.reply)
        candidates: list[str] = [content]
        match = re.search(r'\{[\s\S]*\}', content)
        if match:
            candidates.append(match.group(0))

        for candidate in candidates:
            try:
                parsed = json.loads(candidate)
                if not isinstance(parsed, dict):
                    continue
                reply = str(parsed.get('reply', '')).strip()
                chart = parsed.get('chart')
                if not reply:
                    continue
                # Safety: avoid false "current/live" claim when no live source is present.
                if re.search(r'\b(current|live|real-time)\b', reply, flags=re.IGNORECASE):
                    reply = re.sub(
                        r'\b(current|live|real-time)\b',
                        'estimated',
                        reply,
                        flags=re.IGNORECASE,
                    )
                if isinstance(chart, dict):
                    labels = chart.get('labels')
                    values = chart.get('values')
                    if isinstance(labels, list) and isinstance(values, list) and len(labels) == len(values) and len(labels) >= 4:
                        safe_labels = [str(item) for item in labels[:12]]
                        safe_values: list[float] = []
                        ok = True
                        for value in values[:12]:
                            try:
                                safe_values.append(float(value))
                            except (TypeError, ValueError):
                                ok = False
                                break
                        if ok and len(safe_labels) == len(safe_values):
                            normalized_chart = {
                                'title': str(chart.get('title', 'Poultry Trend')).strip() or 'Poultry Trend',
                                'type': 'bar' if str(chart.get('type', 'line')).lower() == 'bar' else 'line',
                                'labels': safe_labels,
                                'values': safe_values,
                                'unit': str(chart.get('unit', '')).strip(),
                                'note': str(chart.get('note', '')).strip(),
                            }
                            return GeminiChatResult(
                                reply=reply,
                                source='gemini',
                                model=raw.model,
                                chart=normalized_chart,
                            )
                return GeminiChatResult(reply=reply, source='gemini', model=raw.model)
            except (json.JSONDecodeError, TypeError, ValueError):
                continue

        return raw

    prompt = (
        'You are PashuMitra AI chatbot for Indian poultry farmers. '
        'Provide concise, practical and safe poultry guidance. '
        'Act as PashuMitra farm assistant and answer the actual user question first. '
        'Use simple words and short sections: Problem, What to do now, Next check. '
        'Avoid generic textbook advice. Ask only essential follow-up questions when details are missing. '
        'If disease is severe, advise contacting a qualified veterinarian. '
        'Respond in plain text.\n\n'
        + '\n'.join(transcript_lines)
        + '\nAssistant:'
    )
    base = _call_gemini_generate_content([{'text': prompt}], timeout=25)
    if wants_image:
        search_query = f'{last_user} poultry farm chicken'
        image = fetch_wikimedia_image(search_query)
        if image is None:
            image = fetch_wikimedia_image('poultry farm chicken')
        if image is not None:
            return GeminiChatResult(
                reply=base.reply,
                source=base.source,
                model=base.model,
                chart=base.chart,
                image=image,
            )
    return base


def check_gemini_health() -> dict[str, Any]:
    api_key = get_env_value('GEMINI_API_KEY')
    if not api_key:
        return {'ok': False, 'reason': 'GEMINI_API_KEY not set'}

    try:
        result = _call_gemini_generate_content([{'text': 'Health check: reply ok'}], timeout=12)
        return {'ok': True, 'model': result.model}
    except HTTPException as exc:
        return {'ok': False, 'reason': str(exc.detail)}
    except Exception as exc:
        return {'ok': False, 'reason': str(exc)}


@app.get('/api/yolov8/health')
def health() -> dict:
    yolo = get_model()
    names = yolo.names if isinstance(yolo.names, dict) else dict(enumerate(yolo.names))
    fallback = get_fallback_model()
    return {
        'status': 'ok',
        'modelPath': loaded_model_path,
        'classes': [str(name) for _, name in sorted(names.items(), key=lambda item: item[0])],
        'fallbackModelPath': loaded_fallback_model_path if fallback else None,
        'weatherProvider': 'openweathermap' if get_env_value('WEATHER_API_KEY') else 'open-meteo',
        'geminiConfigured': bool(get_env_value('GEMINI_API_KEY')),
        'geminiModel': GEMINI_MODEL,
    }


@app.get('/api/gemini/health')
def gemini_health() -> dict:
    return check_gemini_health()


async def _run_yolo_analysis(
    images: List[UploadFile],
    positions: List[str],
    conf: float,
    iou: float,
) -> dict[str, Any]:
    if not images:
        raise HTTPException(status_code=400, detail='No images were uploaded.')

    if len(images) != len(positions):
        raise HTTPException(status_code=400, detail='images and positions count must match.')

    yolo = get_model()
    conf = max(0.01, min(conf, 0.9))
    iou = max(0.05, min(iou, 0.95))
    results = []

    for image_file, position in zip(images, positions):
        raw = await image_file.read()
        try:
            image = Image.open(io.BytesIO(raw)).convert('RGB')
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f'Invalid image: {image_file.filename}') from exc

        try:
            prediction = yolo(image, conf=conf, iou=iou, verbose=False)[0]
        except Exception as exc:
            raise HTTPException(
                status_code=500,
                detail=(
                    f'YOLO inference failed for {image_file.filename or "upload.jpg"} '
                    f'at position "{position}": {exc}'
                ),
            ) from exc

        detections = []
        if prediction.boxes is not None:
            for box in prediction.boxes:
                class_id = int(box.cls.item())
                confidence = float(box.conf.item())
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                detections.append(
                    {
                        'className': str(yolo.names[class_id]),
                        'confidence': round(confidence, 4),
                        'bbox': [round(float(x1), 2), round(float(y1), 2), round(float(x2), 2), round(float(y2), 2)],
                        'source': 'primary',
                    }
                )

        poultry_found = any(looks_like_poultry_class(detection['className']) for detection in detections)

        if not poultry_found:
            fallback = get_fallback_model()
            if fallback is not None:
                try:
                    # Aggressive bird-only fallback pass to recover missed hens.
                    fallback_conf = max(0.01, min(conf, 0.10))
                    fallback_pred = fallback(
                        image,
                        conf=fallback_conf,
                        iou=iou,
                        imgsz=1536,
                        classes=[14],
                        augment=True,
                        verbose=False,
                    )[0]
                    if fallback_pred.boxes is None or len(fallback_pred.boxes) == 0:
                        fallback_pred = fallback(
                            image,
                            conf=0.008,
                            iou=iou,
                            imgsz=1920,
                            classes=[14],
                            augment=True,
                            verbose=False,
                        )[0]
                    if fallback_pred.boxes is not None:
                        for box in fallback_pred.boxes:
                            confidence = float(box.conf.item())
                            x1, y1, x2, y2 = box.xyxy[0].tolist()
                            detections.append(
                                {
                                    'className': 'bird',
                                    'confidence': round(confidence, 4),
                                    'bbox': [
                                        round(float(x1), 2),
                                        round(float(y1), 2),
                                        round(float(x2), 2),
                                        round(float(y2), 2),
                                    ],
                                    'source': 'fallback-coco',
                                }
                            )
                except Exception:
                    pass

        results.append(
            {
                'position': position,
                'filename': image_file.filename or 'upload.jpg',
                'width': image.width,
                'height': image.height,
                'detections': detections,
            }
        )

    return {
        'model': 'yolov8',
        'modelPath': loaded_model_path,
        'fallbackModelPath': loaded_fallback_model_path,
        'conf': conf,
        'iou': iou,
        'imageCount': len(results),
        'results': results,
    }


@app.post('/api/yolov8/analyze')
async def analyze(
    images: List[UploadFile] = File(...),
    positions: List[str] = Form(...),
    conf: float = Form(0.2),
    iou: float = Form(0.45),
) -> dict:
    return await _run_yolo_analysis(images=images, positions=positions, conf=conf, iou=iou)


@app.post('/api/farm/analyze')
async def farm_analyze(
    images: List[UploadFile] = File(...),
    positions: List[str] = Form(...),
    conf: float = Form(0.2),
    iou: float = Form(0.45),
) -> dict[str, Any]:
    base = await _run_yolo_analysis(images=images, positions=positions, conf=conf, iou=iou)
    analysis = _build_farm_analysis(base['results'])
    return {
        'detection': base,
        'analysis': analysis.model_dump(),
    }


@app.post('/api/insights/weather')
def weather_insights(payload: WeatherRequest) -> dict:
    try:
        snapshot = fetch_weather_snapshot(payload)
    except requests.RequestException as exc:
        raise HTTPException(status_code=502, detail=f'Weather API call failed: {exc}') from exc

    return {
        'snapshot': snapshot,
        'alerts': generate_weather_alerts(snapshot),
    }


@app.post('/api/insights/suggestions')
def suggestions(payload: SuggestionRequest) -> dict:
    fallback: list[str] = []
    output_language = resolve_output_language(payload.language)
    prompt = (
        'You are a senior poultry farm advisor for Indian farmers. '
        'Use findings, score and weather alerts to produce practical actions in simple language.\n'
        'Return strict JSON only with schema:\n'
        '{"suggestions":[{"priority":"Immediate|Today|This Week","zone":"Front|Left|Right|Top|Back|Overall",'
        '"action":"...","why":"..."}]}\n'
        'Rules: return only 4 to 6 suggestions, no duplicate action text, include exact zone.\n'
        'Keep each action concise (under 12 words) and practical.\n'
        'Keep each why concise (under 14 words), clear and farmer-friendly.\n\n'
        'Give complementary advisory suggestions, not the same direct action checklist.\n'
        'Prefer preventive insights, monitoring advice, and risk explanation over repeating direct actions.\n'
        'Do not invent missing objects. If fan/light/feeder is not evidenced, do not claim it exists.\n'
        'Base each suggestion only on provided findings, score, and weather alerts.\n\n'
        'Important: Keep "priority" and "zone" values exactly in English from allowed values. '
        f'But write "action" and "why" in {output_language}.\n\n'
        f'Location: {payload.location}\n'
        f'Findings: {payload.findings}\n'
        f'Score: {payload.score}\n'
        f'Weather alerts: {payload.weatherAlerts}\n'
    )
    output, source, resolved_model, error = generate_gemini_suggestions_with_meta([{'text': prompt}], fallback)
    output = _ground_suggestions(payload, output, fallback)

    return {
        'model': GEMINI_MODEL,
        'suggestions': output,
        'source': source,
        'resolvedModel': resolved_model,
        'error': error,
    }


@app.post('/api/insights/suggestions-vision')
async def suggestions_vision(
    payload_json: str = Form(...),
    images: List[UploadFile] = File(default=[]),
) -> dict:
    try:
        payload = SuggestionRequest.model_validate_json(payload_json)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f'Invalid payload_json: {exc}') from exc

    fallback: list[str] = []

    if not get_env_value('GEMINI_API_KEY'):
        return {
            'model': GEMINI_MODEL,
            'suggestions': [],
            'source': 'fallback',
            'resolvedModel': None,
            'error': 'GEMINI_API_KEY is not configured.',
        }

    parts: list[dict[str, Any]] = [
        {
            'text': (
            'You are a senior poultry farm advisor. Analyze these farm photos and context. '
            'Detect practical issues and return valid JSON only in this schema:\n'
            '{"suggestions":[{"priority":"Immediate|Today|This Week","action":"...",'
            '"why":"...","zone":"Front|Left|Right|Top|Back|Overall"}]}\n'
            'Rules: no generic advice, no medical diagnosis, give actionable farm operations guidance. '
            'Rules: return only 4 to 6 suggestions, no duplicate actions, include zone in every suggestion.\n'
            'Keep each action concise (under 12 words) and practical.\n'
            'Keep each why concise (under 14 words), clear and farmer-friendly.\n\n'
            'Give complementary advisory suggestions, not the same direct action checklist.\n'
            'Prefer preventive insights, monitoring advice, and risk explanation over repeating direct actions.\n'
            'Do not invent missing objects. If fan/light/feeder is not evidenced in findings/images, do not claim it exists.\n'
            'Base each suggestion only on visible evidence plus weather alerts.\n\n'
            'Important: Keep "priority" and "zone" values exactly in English from allowed values. '
            f'But write "action" and "why" in {resolve_output_language(payload.language)}.\n\n'
            f'Location: {payload.location}\n'
            f'Findings from detector: {payload.findings}\n'
            f'Farm score: {payload.score}\n'
            f'Weather alerts: {payload.weatherAlerts}\n'
            )
        }
    ]

    for upload in images[:5]:
        try:
            blob = await upload.read()
            if not blob:
                continue
            # Keep payload bounded for stability.
            if len(blob) > 3 * 1024 * 1024:
                continue
            parts.append(
                {
                    'inline_data': {
                        'mime_type': upload.content_type or 'image/jpeg',
                        'data': base64.b64encode(blob).decode('ascii'),
                    }
                }
            )
        except Exception:
            continue

    output, source, resolved_model, error = generate_gemini_suggestions_with_meta(parts, fallback)
    output = _ground_suggestions(payload, output, fallback)

    return {
        'model': GEMINI_MODEL,
        'suggestions': output,
        'source': source,
        'resolvedModel': resolved_model,
        'error': error,
    }


@app.post('/api/chat/respond')
def chat_respond(payload: ChatRequest) -> dict:
    if not payload.messages:
        raise HTTPException(status_code=400, detail='messages cannot be empty')

    result = generate_gemini_chat_reply(payload)

    return {
        'model': GEMINI_MODEL,
        'reply': result.reply,
        'source': result.source,
        'resolvedModel': result.model,
        'error': result.error,
        'chart': result.chart,
        'image': result.image,
    }


@app.post('/api/farm/feedback')
def farm_feedback(payload: FarmFeedbackRequest) -> dict[str, Any]:
    feedback_dir = BASE_DIR / 'feedback'
    feedback_dir.mkdir(parents=True, exist_ok=True)
    feedback_path = feedback_dir / 'farm_feedback.jsonl'
    record = {
        'timestamp': datetime.now(timezone.utc).isoformat(),
        'imageCount': payload.imageCount,
        'note': payload.note,
        'flaggedIssues': payload.flaggedIssues,
        'expectedComponents': payload.expectedComponents,
        'predictedScore': payload.predictedScore,
    }
    with feedback_path.open('a', encoding='utf-8') as fp:
        fp.write(json.dumps(record, ensure_ascii=False) + '\n')
    return {
        'status': 'ok',
        'message': 'Feedback saved for model improvement.',
        'path': str(feedback_path),
    }


