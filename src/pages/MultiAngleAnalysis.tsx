import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { analyzeWithYolo, type YoloAnalyzeResponse, type YoloImageResult } from '../services/yolo'
import { fetchGeminiVisionSuggestions, fetchWeatherInsights } from '../services/insights'

type AngleInput = {
  id: string
  label: string
}

type ZoneFinding = {
  zone: string
  issue: string
  action: string
  severity: 'High' | 'Medium' | 'Low'
}

type MetricScore = {
  cleanliness: number
  density: number
  ventilation: number
  lighting: number
  spaceUsage: number
  overall: number
}

type FarmerAction = {
  priority: 'Immediate' | 'Today' | 'This Week'
  text: string
}

type LabeledImageResult = YoloImageResult & {
  label: string
}

type GeminiSuggestionView = {
  priority: 'Immediate' | 'Today' | 'This Week'
  zone: string
  suggestion: string
}

type SelectedImage = {
  id: string
  file: File
  previewUrl: string
}

const angleInputs: AngleInput[] = [
  { id: 'front', label: 'Front View' },
  { id: 'left', label: 'Left Side' },
  { id: 'right', label: 'Right Side' },
  { id: 'top', label: 'Top or Wide View' },
  { id: 'back', label: 'Back View' },
]

const MAX_IMAGES = 5

const CLASS_ALIASES = {
  hen: ['hen', 'chicken', 'bird', 'broiler', 'layer', 'poultry'],
  waste: ['waste', 'manure', 'litter', 'garbage', 'dirty'],
  feeder: ['feeder', 'feed_tray', 'feed_line', 'feed'],
  ventilation: ['fan', 'window', 'vent', 'exhaust'],
  light: ['light', 'bulb', 'lamp', 'led', 'dark'],
}

function matchesAlias(className: string, keywords: string[]): boolean {
  const normalized = className.toLowerCase().replace(/[-\s]/g, '_')
  return keywords.some((keyword) => normalized === keyword || normalized.includes(keyword))
}

function countByAlias(image: YoloImageResult, key: keyof typeof CLASS_ALIASES): number {
  const keywords = CLASS_ALIASES[key]
  return image.detections.filter((d) => matchesAlias(d.className, keywords)).length
}

function getClassCounts(image: YoloImageResult): Array<{ className: string; count: number }> {
  const map = new Map<string, number>()
  for (const detection of image.detections) {
    map.set(detection.className, (map.get(detection.className) ?? 0) + 1)
  }
  return Array.from(map.entries())
    .map(([className, count]) => ({ className, count }))
    .sort((a, b) => b.count - a.count)
}

function getAverageConfidence(image: YoloImageResult): number {
  if (image.detections.length === 0) return 0
  const total = image.detections.reduce((sum, item) => sum + item.confidence, 0)
  return total / image.detections.length
}

function hasFarmSignals(image: YoloImageResult): boolean {
  return (
    countByAlias(image, 'hen') > 0 ||
    countByAlias(image, 'waste') > 0 ||
    countByAlias(image, 'feeder') > 0 ||
    countByAlias(image, 'ventilation') > 0 ||
    countByAlias(image, 'light') > 0
  )
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value))
}

function buildFindings(results: LabeledImageResult[]): ZoneFinding[] {
  const findings: ZoneFinding[] = []
  const farmSignalDetected = results.some((image) => hasFarmSignals(image))

  if (results.length > 0 && !farmSignalDetected) {
    findings.push({
      zone: 'Overall',
      issue: 'Uploaded photos do not look like poultry-farm scenes for the current model',
      action:
        'Upload clear poultry farm photos (hens, feeder lines, floor litter, vents, lights) or use poultry-trained model classes.',
      severity: 'High',
    })
  }

  for (const image of results) {
    if (image.detections.length === 0) {
      findings.push({
        zone: image.label,
        issue: 'No detectable farm objects in this image',
        action: `Retake ${image.label.toLowerCase()} with a wider, clear poultry-shed view.`,
        severity: 'Low',
      })
      continue
    }

    const avgConfidence = getAverageConfidence(image)
    const topClasses = getClassCounts(image)
      .slice(0, 3)
      .map((item) => `${item.className} (${item.count})`)
      .join(', ')

    findings.push({
      zone: image.label,
      issue: `Detected ${image.detections.length} object(s) [avg conf ${(avgConfidence * 100).toFixed(0)}%]`,
      action: topClasses ? `Top classes: ${topClasses}` : 'No reliable class summary.',
      severity: avgConfidence < 0.35 ? 'Low' : 'Medium',
    })

    const hens = countByAlias(image, 'hen')
    const waste = countByAlias(image, 'waste')
    const feeders = countByAlias(image, 'feeder')
    const vents = countByAlias(image, 'ventilation')
    const lights = countByAlias(image, 'light')

    if (waste > 0) {
      findings.push({
        zone: image.label,
        issue: `${waste} waste hotspot(s) detected`,
        action: `Remove waste from ${image.label.toLowerCase()} and replace wet litter immediately.`,
        severity: 'High',
      })
    }

    if (hens > feeders * 40 && hens > 35) {
      findings.push({
        zone: image.label,
        issue: 'Overcrowding near feeding area',
        action: `Reduce hens in ${image.label.toLowerCase()} or add at least 1 feeder line.`,
        severity: 'High',
      })
    }

    if (hens > 0 && vents === 0) {
      findings.push({
        zone: image.label,
        issue: 'Poor airflow indicators',
        action: `Add fan near ${image.label.toLowerCase()} and open ventilation points.`,
        severity: 'Medium',
      })
    }

    if (hens > 0 && lights === 0) {
      findings.push({
        zone: image.label,
        issue: 'Low lighting coverage',
        action: `Improve lighting in dark zones around ${image.label.toLowerCase()}.`,
        severity: 'Low',
      })
    }
  }

  return findings
}

function computeScores(results: LabeledImageResult[], findings: ZoneFinding[]): MetricScore {
  if (results.length === 0) {
    return { cleanliness: 0, density: 0, ventilation: 0, lighting: 0, spaceUsage: 0, overall: 0 }
  }

  const totalWaste = results.reduce((sum, image) => sum + countByAlias(image, 'waste'), 0)
  const totalHens = results.reduce((sum, image) => sum + countByAlias(image, 'hen'), 0)
  const totalFeeders = results.reduce((sum, image) => sum + countByAlias(image, 'feeder'), 0)
  const totalVent = results.reduce((sum, image) => sum + countByAlias(image, 'ventilation'), 0)
  const totalLight = results.reduce((sum, image) => sum + countByAlias(image, 'light'), 0)
  const totalDetections = results.reduce((sum, image) => sum + image.detections.length, 0)
  const farmSignalCount = results.filter((image) => hasFarmSignals(image)).length

  if (totalDetections === 0 || farmSignalCount === 0) {
    return { cleanliness: 0, density: 0, ventilation: 0, lighting: 0, spaceUsage: 0, overall: 0 }
  }

  const overcrowdedZones = findings.filter((f) => f.issue.toLowerCase().includes('overcrowding')).length
  const lowVentZones = findings.filter((f) => f.issue.toLowerCase().includes('airflow')).length
  const lowLightZones = findings.filter((f) => f.issue.toLowerCase().includes('lighting')).length

  const cleanliness = clamp(100 - totalWaste * 8)
  const density = clamp(100 - overcrowdedZones * 18 - Math.max(0, totalHens - totalFeeders * 45) * 0.2)
  const ventilation = clamp(100 - lowVentZones * 20 - Math.max(0, results.length - totalVent) * 6)
  const lighting = clamp(100 - lowLightZones * 16 - Math.max(0, results.length - totalLight) * 5)
  const spaceUsage = clamp(100 - overcrowdedZones * 15)
  const overall = Math.round((cleanliness + density + ventilation + lighting + spaceUsage) / 5)

  return {
    cleanliness: Math.round(cleanliness),
    density: Math.round(density),
    ventilation: Math.round(ventilation),
    lighting: Math.round(lighting),
    spaceUsage: Math.round(spaceUsage),
    overall,
  }
}

function buildSmartAlerts(findings: ZoneFinding[], score: MetricScore): string[] {
  const alerts: string[] = []

  if (score.overall === 0) {
    return ['Uploaded images are not recognized as poultry farm views. Please upload proper farm photos.']
  }

  if (findings.some((f) => f.issue.toLowerCase().includes('airflow')) || score.ventilation < 70) {
    alerts.push('Improve ventilation')
  }
  if (findings.some((f) => f.issue.toLowerCase().includes('lighting')) || score.lighting < 70) {
    alerts.push('Improve lighting in dark zones')
  }
  if (findings.some((f) => f.issue.toLowerCase().includes('waste')) || score.cleanliness < 75) {
    alerts.push('Waste/litter issue detected - clean affected area')
  }
  if (findings.some((f) => f.issue.toLowerCase().includes('overcrowding'))) {
    alerts.push('Overcrowding detected - reduce bird density')
  }

  if (alerts.length === 0) {
    alerts.push('No critical alerts detected')
  }

  return Array.from(new Set(alerts))
}

function buildActionSuggestions(findings: ZoneFinding[]): string[] {
  const suggestions: string[] = []
  const nonPoultry = findings.some((f) =>
    f.issue.toLowerCase().includes('do not look like poultry-farm scenes'),
  )

  if (nonPoultry) {
    return ['Poultry farm not confirmed. Please upload clearer poultry farm photos and scan again.']
  }

  const normalizeZone = (zone: string) => {
    const value = zone.toLowerCase()
    if (value.includes('left')) return 'left section'
    if (value.includes('right')) return 'right side'
    if (value.includes('back')) return 'back area'
    if (value.includes('front')) return 'front section'
    if (value.includes('top')) return 'top section'
    return `${zone.toLowerCase()} area`
  }

  for (const finding of findings) {
    const zone = normalizeZone(finding.zone)
    const issue = finding.issue.toLowerCase()

    if (issue.includes('overcrowding')) suggestions.push(`Reduce hens in ${zone}`)
    if (issue.includes('waste')) suggestions.push(`Clean waste from ${zone}`)
    if (issue.includes('airflow')) suggestions.push(`Add fan near ${zone}`)
    if (issue.includes('lighting')) suggestions.push(`Improve lighting in ${zone}`)
  }

  return Array.from(new Set(suggestions))
}

function buildFarmerActions(
  score: MetricScore,
  smartAlerts: string[],
  baseSuggestions: string[],
): FarmerAction[] {
  if (score.overall === 0) {
    return [
      {
        priority: 'Immediate',
        text: 'Retake and upload poultry-shed photos with birds, feeders, litter floor, fans/vents, and lighting.',
      },
      {
        priority: 'Today',
        text: 'Upload 4-5 angles: Front, Left, Right, Top/Wide, and Back view.',
      },
    ]
  }

  const output: FarmerAction[] = []
  const alertsText = smartAlerts.join(' ').toLowerCase()

  if (alertsText.includes('high temperature')) {
    output.push({ priority: 'Immediate', text: 'High temperature detected - Turn ON fans to reduce heat.' })
  }
  if (alertsText.includes('humidity is high')) {
    output.push({ priority: 'Immediate', text: 'Humidity is high - Improve ventilation and keep litter dry.' })
  }

  for (const suggestion of baseSuggestions) {
    const lower = suggestion.toLowerCase()
    if (lower.includes('reduce hens')) {
      output.push({ priority: 'Today', text: suggestion })
      continue
    }
    if (lower.includes('clean waste')) {
      output.push({ priority: 'Today', text: suggestion })
      continue
    }
    if (lower.includes('fan') || lower.includes('ventilation')) {
      output.push({ priority: 'Today', text: suggestion })
      continue
    }
    output.push({ priority: 'This Week', text: suggestion })
  }

  output.push({ priority: 'This Week', text: 'Re-scan after fixes to verify score improvement.' })

  if (output.length === 0) {
    output.push({ priority: 'Today', text: 'No major risk detected in uploaded farm photos.' })
  }

  const seen = new Set<string>()
  return output.filter((item) => {
    const key = `${item.priority}-${item.text}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function parseGeminiSuggestionToAction(suggestion: string): FarmerAction | null {
  const trimmed = suggestion.trim()
  if (!trimmed) return null
  if (/^[\[\]\{\},]+$/.test(trimmed)) return null
  if (/^"?\w+"?\s*:/.test(trimmed)) return null

  const priorityMatch = trimmed.match(/\[(Immediate|Today|This Week)\]/i)
  const priority = (priorityMatch?.[1] ?? 'Today') as FarmerAction['priority']

  const withoutTags = trimmed
    .split(/\s*\|\s*Why:\s*/i)[0]
    .replace(/\[(Immediate|Today|This Week)\]/gi, '')
    .replace(/\[(Front|Left|Right|Top|Back|Overall)\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!withoutTags) return null
  const text = withoutTags.length > 120 ? `${withoutTags.slice(0, 117)}...` : withoutTags
  return { priority, text }
}

function buildFarmerActionsFromGemini(suggestions: string[]): FarmerAction[] {
  const output: FarmerAction[] = []
  const seen = new Set<string>()

  for (const suggestion of suggestions) {
    const action = parseGeminiSuggestionToAction(suggestion)
    if (!action) continue
    const key = `${action.priority}-${action.text.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    output.push(action)
  }

  return output.slice(0, 5)
}

function parseGeminiSuggestionView(suggestion: string): GeminiSuggestionView | null {
  const trimmed = suggestion.trim()
  if (!trimmed) return null

  const priorityMatch = trimmed.match(/\[(Immediate|Today|This Week)\]/i)
  const zoneMatch = trimmed.match(/\[(Front|Left|Right|Top|Back|Overall)\]/i)

  const priority = (priorityMatch?.[1] ?? 'Today') as GeminiSuggestionView['priority']
  const zone = zoneMatch?.[1] ?? 'Overall'
  const text = trimmed
    .split(/\s*\|\s*Why:\s*/i)[0]
    .replace(/\[(Immediate|Today|This Week)\]/gi, '')
    .replace(/\[(Front|Left|Right|Top|Back|Overall)\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) return null
  return { priority, zone, suggestion: text }
}

export function MultiAngleAnalysis() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const [images, setImages] = useState<SelectedImage[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanData, setScanData] = useState<YoloAnalyzeResponse | null>(null)
  const [location, setLocation] = useState('Pune, Maharashtra')
  const [weatherAlerts, setWeatherAlerts] = useState<string[]>([])
  const [weatherSnapshot, setWeatherSnapshot] = useState<{
    source: string
    temperatureC: number
    humidity: number
    windKph: number
    condition: string
  } | null>(null)
  const [geminiSuggestions, setGeminiSuggestions] = useState<string[]>([])
  const [geminiSource, setGeminiSource] = useState<'gemini' | 'fallback' | null>(null)
  const [geminiResolvedModel, setGeminiResolvedModel] = useState<string | null>(null)
  const [insightError, setInsightError] = useState<string | null>(null)
  const [conf, setConf] = useState(0.2)
  const [iou, setIou] = useState(0.45)

  useEffect(() => {
    return () => {
      for (const image of images) {
        URL.revokeObjectURL(image.previewUrl)
      }
    }
  }, [images])

  const uploadedCount = images.length

  const preparedInputs = useMemo(
    () =>
      images.map((image, index) => ({
        position: angleInputs[index]?.id ?? `extra-${index + 1}`,
        file: image.file,
      })),
    [images],
  )

  const labeledResults = useMemo(() => {
    if (!scanData) return []

    return scanData.results.map((result) => {
      const label = angleInputs.find((angle) => angle.id === result.position)?.label ?? result.position
      return { ...result, label }
    })
  }, [scanData])

  const findings = useMemo(() => buildFindings(labeledResults), [labeledResults])
  const score = useMemo(() => computeScores(labeledResults, findings), [labeledResults, findings])
  const smartAlerts = useMemo(() => buildSmartAlerts(findings, score), [findings, score])
  const actionSuggestions = useMemo(() => buildActionSuggestions(findings), [findings])
  const activeAlerts = weatherAlerts.length > 0 ? weatherAlerts : smartAlerts
  const displayAlerts = useMemo(() => Array.from(new Set(activeAlerts)), [activeAlerts])
  const geminiActions = useMemo(() => buildFarmerActionsFromGemini(geminiSuggestions), [geminiSuggestions])
  const geminiSuggestionViews = useMemo(
    () =>
      geminiSuggestions
        .map((item) => parseGeminiSuggestionView(item))
        .filter((item): item is GeminiSuggestionView => item !== null)
        .slice(0, 5),
    [geminiSuggestions],
  )
  const farmerActions = useMemo(
    () =>
      geminiActions.length > 0
        ? geminiActions
        : buildFarmerActions(score, displayAlerts, actionSuggestions),
    [geminiActions, score, displayAlerts, actionSuggestions],
  )
  const poultryConfirmed = score.overall > 0

  const detectedClasses = useMemo(
    () =>
      Array.from(
        new Set(labeledResults.flatMap((image) => image.detections.map((detection) => detection.className))),
      ),
    [labeledResults],
  )

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return

    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    setImages((prev) => {
      const existing = new Set(prev.map((img) => `${img.file.name}-${img.file.size}-${img.file.lastModified}`))
      const next = [...prev]

      for (const file of incoming) {
        if (next.length >= MAX_IMAGES) break
        const key = `${file.name}-${file.size}-${file.lastModified}`
        if (existing.has(key)) continue
        existing.add(key)
        next.push({
          id: key,
          file,
          previewUrl: URL.createObjectURL(file),
        })
      }

      return next
    })
  }

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  const openPicker = () => {
    if (images.length >= MAX_IMAGES) {
      setScanError(`Maximum ${MAX_IMAGES} photos allowed.`)
      return
    }
    setScanError(null)
    setPickerOpen(true)
  }

  const openCamera = () => {
    setPickerOpen(false)
    cameraInputRef.current?.click()
  }

  const openDevicePicker = () => {
    setPickerOpen(false)
    fileInputRef.current?.click()
  }

  const handleScan = async () => {
    setScanError(null)
    setInsightError(null)
    setGeminiSource(null)
    setGeminiResolvedModel(null)

    if (preparedInputs.length === 0) {
      setScanError('Please add at least one photo before scanning.')
      return
    }

    setIsScanning(true)
    try {
      const response = await analyzeWithYolo(preparedInputs, { conf, iou })
      setScanData(response)

      const derivedLabeled = response.results.map((result) => {
        const label = angleInputs.find((angle) => angle.id === result.position)?.label ?? result.position
        return { ...result, label }
      })
      const derivedFindings = buildFindings(derivedLabeled)
      const derivedScore = computeScores(derivedLabeled, derivedFindings)

      if (derivedScore.overall === 0) {
        setWeatherAlerts(['Poultry farm not confirmed from uploaded images. Please upload proper poultry farm photos.'])
        setWeatherSnapshot(null)
        setGeminiSuggestions([])
        return
      }

      let alertsForSuggestions = buildSmartAlerts(derivedFindings, derivedScore)
      try {
        const weather = await fetchWeatherInsights(location)
        alertsForSuggestions = weather.alerts
        setWeatherAlerts(weather.alerts)
        setWeatherSnapshot({
          source: weather.snapshot.source,
          temperatureC: weather.snapshot.temperatureC,
          humidity: weather.snapshot.humidity,
          windKph: weather.snapshot.windKph,
          condition: weather.snapshot.condition,
        })
      } catch (error) {
        setInsightError(error instanceof Error ? error.message : 'Weather insight failed. Using fallback alerts.')
        setWeatherAlerts(alertsForSuggestions)
        setWeatherSnapshot(null)
      }

      try {
        const gemini = await fetchGeminiVisionSuggestions(
          {
          location,
          findings: derivedFindings,
          score: derivedScore,
          weatherAlerts: alertsForSuggestions,
          },
          preparedInputs.map((item) => item.file),
        )
        setGeminiSuggestions(gemini.suggestions)
        setGeminiSource(gemini.source ?? null)
        setGeminiResolvedModel(gemini.resolvedModel ?? null)
        if (gemini.source === 'fallback' && gemini.error) {
          setInsightError(`Gemini unavailable: ${gemini.error}`)
        }
      } catch (error) {
        setInsightError(error instanceof Error ? error.message : 'Gemini suggestion request failed.')
        setGeminiSuggestions([])
        setGeminiSource(null)
        setGeminiResolvedModel(null)
      }
    } catch (error) {
      setScanError(error instanceof Error ? error.message : 'Failed to run YOLOv8 scan.')
      setScanData(null)
    } finally {
      setIsScanning(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-pashu-brown/10 bg-gradient-to-r from-pashu-brown to-[#2e5d3a] text-white p-8 shadow-pashu-lg"
      >
        <p className="text-xs uppercase tracking-wider text-white/80">AI Farm Intelligence</p>
        <h1 className="mt-2 text-3xl md:text-4xl font-extrabold">Advanced Object Detection - Multi-Angle Farm Analysis</h1>
        <p className="mt-3 max-w-4xl text-white/90 text-sm md:text-base">
          One button upload flow with camera/gallery selection, quick scan, and professional farm improvement report.
        </p>
      </motion.div>

      <section className="mt-8 rounded-2xl border border-pashu-brown/10 bg-white shadow-pashu p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-pashu-brown">1. Add Photos and Scan</h2>
            <p className="text-sm text-pashu-brown/65 mt-1">Use camera or select from device. You can add up to 5 photos.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-pashu-yellow/40 text-pashu-brown border border-pashu-brown/15">
              {uploadedCount}/{MAX_IMAGES} photos
            </span>
            <button
              type="button"
              onClick={openPicker}
              className="px-5 py-2.5 rounded-lg bg-pashu-brown text-white text-sm font-semibold hover:bg-pashu-brown/90 transition-colors"
            >
              Add Photos
            </button>
            <button
              type="button"
              onClick={handleScan}
              className="px-5 py-2.5 rounded-lg bg-pashu-red text-white text-sm font-semibold hover:bg-red-700 transition-colors"
            >
              {isScanning ? 'Scanning...' : 'Scan Now'}
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            addFiles(event.target.files)
            event.currentTarget.value = ''
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(event) => {
            addFiles(event.target.files)
            event.currentTarget.value = ''
          }}
        />

        {pickerOpen && (
          <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white border border-pashu-brown/10 shadow-pashu-lg p-5">
              <h3 className="text-lg font-semibold text-pashu-brown">Add Farm Photos</h3>
              <p className="mt-1 text-sm text-pashu-brown/70">
                Choose camera or device gallery. You can upload up to {MAX_IMAGES} images.
              </p>
              <p className="mt-1 text-xs text-pashu-brown/60">
                Tip: If camera allows one photo at a time, tap Add Photos again to capture next photo.
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={openCamera}
                  className="rounded-lg border border-pashu-brown/15 bg-pashu-yellow/20 px-4 py-3 text-sm font-semibold text-pashu-brown hover:bg-pashu-yellow/30"
                >
                  Open Camera
                </button>
                <button
                  type="button"
                  onClick={openDevicePicker}
                  className="rounded-lg bg-pashu-red px-4 py-3 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Select from Device
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="mt-3 w-full rounded-lg border border-pashu-brown/15 px-4 py-2 text-sm text-pashu-brown hover:bg-pashu-brown/5"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 rounded-xl border border-pashu-brown/10 p-4 bg-pashu-yellow/10">
          <label className="text-sm font-medium text-pashu-brown">Location for Weather Alerts</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-2 w-full rounded-lg border border-pashu-brown/20 px-3 py-2 text-sm text-pashu-brown focus:outline-none focus:ring-2 focus:ring-pashu-red/30"
            placeholder="e.g. Pune, Maharashtra"
          />
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {images.map((image, index) => (
            <div key={image.id} className="rounded-xl border border-pashu-brown/10 bg-white overflow-hidden">
              <div className="aspect-[4/3] bg-pashu-yellow/10 overflow-hidden">
                <img src={image.previewUrl} alt={image.file.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-3">
                <p className="text-xs font-semibold text-pashu-brown">{angleInputs[index]?.label ?? `Photo ${index + 1}`}</p>
                <p className="text-xs text-pashu-brown/70 truncate mt-1">{image.file.name}</p>
                <button
                  type="button"
                  onClick={() => removeImage(image.id)}
                  className="mt-2 text-xs text-red-700 hover:text-red-800"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {Array.from({ length: Math.max(0, MAX_IMAGES - images.length) }).map((_, idx) => (
            <div key={`empty-${idx}`} className="rounded-xl border-2 border-dashed border-pashu-brown/20 bg-pashu-yellow/10 p-4 text-center text-sm text-pashu-brown/60">
              Empty slot
            </div>
          ))}
        </div>

        {scanError && (
          <p className="mt-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{scanError}</p>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-pashu-brown/10 bg-white shadow-pashu p-6">
        <h2 className="text-xl font-semibold text-pashu-brown">2. Scan Decision</h2>
        {!scanData ? (
          <p className="mt-3 text-pashu-brown/70">Upload 4-5 images and click Scan Now.</p>
        ) : poultryConfirmed ? (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800 text-sm">
            <p className="font-semibold">Poultry farm detected in uploaded photos.</p>
            <p className="mt-1">Object analysis completed. Follow the action plan below.</p>
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 text-sm">
            <p className="font-semibold">Poultry farm not confirmed.</p>
            <p className="mt-1">
              Upload clear poultry farm images (birds, feeders, litter, fans/vents, lights) from 4-5 angles and scan again.
            </p>
          </div>
        )}
      </section>

      <section className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-pashu-brown/10 bg-white shadow-pashu p-6">
          <h2 className="text-xl font-semibold text-pashu-brown">3. Detection Report</h2>
          {!scanData ? (
            <p className="mt-4 text-pashu-brown/70">Scan to generate report.</p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg border border-pashu-brown/10 bg-pashu-yellow/15 px-3 py-2 text-sm text-pashu-brown/80">
                Model: <strong>{scanData.model}</strong>
                {scanData.modelPath ? <> | Path: <strong>{scanData.modelPath}</strong></> : null}
                {scanData.conf !== undefined ? <> | conf: <strong>{scanData.conf}</strong></> : null}
                {scanData.iou !== undefined ? <> | iou: <strong>{scanData.iou}</strong></> : null}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-pashu-brown/10 p-3">
                  <div className="flex items-center justify-between text-sm text-pashu-brown">
                    <span>Confidence (next scan)</span>
                    <span className="font-semibold">{conf.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0.05} max={0.8} step={0.05} value={conf} onChange={(e) => setConf(Number(e.target.value))} className="w-full mt-2" />
                </div>
                <div className="rounded-lg border border-pashu-brown/10 p-3">
                  <div className="flex items-center justify-between text-sm text-pashu-brown">
                    <span>IoU (next scan)</span>
                    <span className="font-semibold">{iou.toFixed(2)}</span>
                  </div>
                  <input type="range" min={0.2} max={0.8} step={0.05} value={iou} onChange={(e) => setIou(Number(e.target.value))} className="w-full mt-2" />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-pashu-brown/10">
                <table className="w-full text-sm">
                  <thead className="bg-pashu-yellow/30 text-pashu-brown">
                    <tr>
                      <th className="text-left px-3 py-2">Position</th>
                      <th className="text-left px-3 py-2">Image</th>
                      <th className="text-right px-3 py-2">Objects</th>
                      <th className="text-right px-3 py-2">Avg conf</th>
                      <th className="text-right px-3 py-2">Hens</th>
                      <th className="text-right px-3 py-2">Waste</th>
                      <th className="text-right px-3 py-2">Vent</th>
                      <th className="text-right px-3 py-2">Light</th>
                    </tr>
                  </thead>
                  <tbody>
                    {labeledResults.map((image) => (
                      <tr key={`${image.position}-${image.filename}`} className="border-t border-pashu-brown/10">
                        <td className="px-3 py-2">{image.label}</td>
                        <td className="px-3 py-2">{image.filename}</td>
                        <td className="px-3 py-2 text-right">{image.detections.length}</td>
                        <td className="px-3 py-2 text-right">{(getAverageConfidence(image) * 100).toFixed(0)}%</td>
                        <td className="px-3 py-2 text-right">{countByAlias(image, 'hen')}</td>
                        <td className="px-3 py-2 text-right">{countByAlias(image, 'waste')}</td>
                        <td className="px-3 py-2 text-right">{countByAlias(image, 'ventilation')}</td>
                        <td className="px-3 py-2 text-right">{countByAlias(image, 'light')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-pashu-brown/10 p-4">
                <h3 className="font-semibold text-pashu-brown">Detected Classes</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {detectedClasses.length === 0 ? (
                    <span className="text-sm text-pashu-brown/65">No classes detected</span>
                  ) : (
                    detectedClasses.map((className) => (
                      <span key={className} className="px-2 py-1 rounded-full bg-pashu-brown/10 text-pashu-brown text-xs">{className}</span>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-pashu-brown">4. What To Do Now</h3>
                <div className="rounded-xl border border-pashu-brown/10 p-4 bg-white">
                  {!scanData ? (
                    <p className="text-sm text-pashu-brown/70">Run scan to get action plan.</p>
                  ) : (
                    <ol className="space-y-2 text-sm text-pashu-brown/85 list-decimal pl-5">
                      {farmerActions.map((item, index) => (
                        <li key={`${item.priority}-${index}`} className="rounded-lg bg-pashu-yellow/10 border border-pashu-brown/10 px-3 py-2">
                          <span className="mr-2 inline-flex items-center rounded-full border border-pashu-brown/20 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                            {item.priority}
                          </span>
                          {item.text}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-pashu-brown/10 bg-white shadow-pashu p-6">
          <h2 className="text-xl font-semibold text-pashu-brown">Farm Health Score</h2>
          <div className="mt-4 rounded-xl bg-pashu-brown text-white p-5 text-center">
            <p className="text-sm text-white/80">Overall score</p>
            <p className="mt-1 text-5xl font-extrabold">{score.overall}</p>
            <p className="text-xs text-white/80">0 to 100</p>
          </div>
          {score.overall === 0 && (
            <p className="mt-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
              Uploaded photos are not recognized as poultry farm context.
            </p>
          )}
          <div className="mt-4 space-y-2 text-sm text-pashu-brown/80">
            <p>Cleanliness: <strong>{score.cleanliness}</strong></p>
            <p>Density: <strong>{score.density}</strong></p>
            <p>Ventilation: <strong>{score.ventilation}</strong></p>
            <p>Lighting: <strong>{score.lighting}</strong></p>
            <p>Space usage: <strong>{score.spaceUsage}</strong></p>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-pashu-brown/10 bg-white shadow-pashu p-6">
        <h2 className="text-xl font-semibold text-pashu-brown">5. Smart Notification System</h2>
        {!scanData ? (
          <p className="mt-4 text-pashu-brown/70">Run scan to generate alerts.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {displayAlerts.map((alert) => (
              <div key={alert} className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
                {alert}
              </div>
            ))}
          </div>
        )}
        {weatherSnapshot && (
          <div className="mt-4 rounded-lg border border-pashu-brown/10 bg-pashu-yellow/15 px-3 py-2 text-sm text-pashu-brown/80">
            Weather source: <strong>{weatherSnapshot.source}</strong> | Temp: <strong>{weatherSnapshot.temperatureC.toFixed(1)}C</strong> | Humidity: <strong>{weatherSnapshot.humidity.toFixed(0)}%</strong> | Wind: <strong>{weatherSnapshot.windKph.toFixed(1)} km/h</strong> | Condition: <strong>{weatherSnapshot.condition}</strong>
          </div>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-pashu-brown/10 bg-white shadow-pashu p-6 mb-6">
        <h2 className="text-xl font-semibold text-pashu-brown">6. Gemini Suggestions</h2>
        {scanData && (
          <p className="mt-2 text-xs text-pashu-brown/70">
            Source: <strong>{geminiSource ?? 'unknown'}</strong>
            {geminiResolvedModel ? <> | Model: <strong>{geminiResolvedModel}</strong></> : null}
          </p>
        )}
        {!scanData ? (
          <p className="mt-4 text-pashu-brown/70">Scan images to generate AI suggestions.</p>
        ) : geminiSuggestionViews.length === 0 ? (
          <p className="mt-4 text-pashu-brown/70">No Gemini suggestions yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {geminiSuggestionViews.map((item, index) => {
              return (
                <div
                  key={`${index}-${item.zone}-${item.suggestion}`}
                  className="rounded-xl border border-pashu-brown/10 bg-pashu-yellow/10 px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-pashu-brown">Suggestion - {item.zone}</p>
                    <span className="inline-flex items-center rounded-full border border-pashu-brown/20 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-pashu-brown">
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-pashu-brown/85">{item.suggestion}</p>
                </div>
              )
            })}
          </div>
        )}
        {insightError && (
          <p className="mt-4 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-sm px-3 py-2">
            {insightError}
          </p>
        )}
      </section>
    </div>
  )
}
