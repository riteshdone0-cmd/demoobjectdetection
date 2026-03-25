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
  coverage: number
  confidence: number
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

type ScanHistoryItem = {
  id: string
  createdAt: string
  location: string
  imageCount: number
  poultryDetected: boolean
  overallScore: number
}

const angleInputs: AngleInput[] = [
  { id: 'front', label: 'Front View' },
  { id: 'left', label: 'Left Side' },
  { id: 'right', label: 'Right Side' },
  { id: 'top', label: 'Top or Wide View' },
  { id: 'back', label: 'Back View' },
]

const MAX_IMAGES = 5
const HISTORY_KEY = 'pashumitra_scan_history_v1'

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

function countByAlias(
  image: YoloImageResult,
  key: keyof typeof CLASS_ALIASES,
  options: { minConfidence?: number } = {},
): number {
  const keywords = CLASS_ALIASES[key]
  const minConfidence = options.minConfidence ?? 0
  return image.detections.filter((d) => d.confidence >= minConfidence && matchesAlias(d.className, keywords)).length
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
    countByAlias(image, 'hen', { minConfidence: 0.25 }) > 0 ||
    countByAlias(image, 'waste', { minConfidence: 0.25 }) > 0 ||
    countByAlias(image, 'feeder', { minConfidence: 0.25 }) > 0 ||
    countByAlias(image, 'ventilation', { minConfidence: 0.25 }) > 0 ||
    countByAlias(image, 'light', { minConfidence: 0.25 }) > 0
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

    const hens = countByAlias(image, 'hen', { minConfidence: 0.35 })
    const waste = countByAlias(image, 'waste', { minConfidence: 0.3 })
    const feeders = countByAlias(image, 'feeder', { minConfidence: 0.3 })
    const vents = countByAlias(image, 'ventilation', { minConfidence: 0.3 })
    const lights = countByAlias(image, 'light', { minConfidence: 0.3 })

    if (waste > 0) {
      findings.push({
        zone: image.label,
        issue: `${waste} waste hotspot(s) detected`,
        action: `Remove waste from ${image.label.toLowerCase()} and replace wet litter immediately.`,
        severity: 'High',
      })
    }

    if (hens > feeders * 60 && hens >= 20) {
      findings.push({
        zone: image.label,
        issue: 'Overcrowding near feeding area',
        action: `Reduce hens in ${image.label.toLowerCase()} or add at least 1 feeder line.`,
        severity: 'High',
      })
    }

    if (hens >= 3 && vents === 0) {
      findings.push({
        zone: image.label,
        issue: 'Poor airflow indicators',
        action: `No fan/vent detected in ${image.label.toLowerCase()}. Add fan and open ventilation points.`,
        severity: 'Medium',
      })
    }

    if (hens >= 3 && lights === 0) {
      findings.push({
        zone: image.label,
        issue: 'Low lighting coverage',
        action: `No light source detected in ${image.label.toLowerCase()}. Add proper shed lighting.`,
        severity: 'Low',
      })
    }

    if (avgConfidence < 0.3) {
      findings.push({
        zone: image.label,
        issue: 'Low detection confidence',
        action: `Retake ${image.label.toLowerCase()} in good lighting with full shed visibility.`,
        severity: 'Low',
      })
    }
  }

  return findings
}

function computeScores(results: LabeledImageResult[], findings: ZoneFinding[]): MetricScore {
  if (results.length === 0) {
    return { cleanliness: 0, density: 0, ventilation: 0, lighting: 0, spaceUsage: 0, coverage: 0, confidence: 0, overall: 0 }
  }

  const totalWaste = results.reduce((sum, image) => sum + countByAlias(image, 'waste', { minConfidence: 0.3 }), 0)
  const totalHens = results.reduce((sum, image) => sum + countByAlias(image, 'hen', { minConfidence: 0.35 }), 0)
  const totalFeeders = results.reduce((sum, image) => sum + countByAlias(image, 'feeder', { minConfidence: 0.3 }), 0)
  const totalVent = results.reduce((sum, image) => sum + countByAlias(image, 'ventilation', { minConfidence: 0.3 }), 0)
  const totalLight = results.reduce((sum, image) => sum + countByAlias(image, 'light', { minConfidence: 0.3 }), 0)
  const totalDetections = results.reduce((sum, image) => sum + image.detections.length, 0)
  const farmSignalCount = results.filter((image) => hasFarmSignals(image)).length
  const avgConfidence =
    results.reduce((sum, image) => sum + getAverageConfidence(image), 0) / Math.max(1, results.length)
  const coverageScore = clamp((farmSignalCount / Math.max(1, results.length)) * 100)
  const confidenceScore = clamp(((avgConfidence - 0.15) / 0.65) * 100)

  if (totalDetections === 0 || farmSignalCount === 0) {
    return { cleanliness: 0, density: 0, ventilation: 0, lighting: 0, spaceUsage: 0, coverage: 0, confidence: 0, overall: 0 }
  }

  const overcrowdedZones = findings.filter((f) => f.issue.toLowerCase().includes('overcrowding')).length
  const lowVentZones = findings.filter((f) => f.issue.toLowerCase().includes('airflow')).length
  const lowLightZones = findings.filter((f) => f.issue.toLowerCase().includes('lighting')).length

  const cleanliness = clamp(100 - totalWaste * 8)
  const density = clamp(100 - overcrowdedZones * 18 - Math.max(0, totalHens - totalFeeders * 45) * 0.2)
  const ventilation = clamp(100 - lowVentZones * 20 - Math.max(0, results.length - totalVent) * 6)
  const lighting = clamp(100 - lowLightZones * 16 - Math.max(0, results.length - totalLight) * 5)
  const spaceUsage = clamp(100 - overcrowdedZones * 15)
  const overall = Math.round(
    cleanliness * 0.22 +
    density * 0.2 +
    ventilation * 0.2 +
    lighting * 0.16 +
    spaceUsage * 0.12 +
    coverageScore * 0.06 +
    confidenceScore * 0.04,
  )

  return {
    cleanliness: Math.round(cleanliness),
    density: Math.round(density),
    ventilation: Math.round(ventilation),
    lighting: Math.round(lighting),
    spaceUsage: Math.round(spaceUsage),
    coverage: Math.round(coverageScore),
    confidence: Math.round(confidenceScore),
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

function normalizeForCompare(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

function extractActionIntent(text: string): string {
  const t = text.toLowerCase()
  if (t.includes('fan') || t.includes('vent') || t.includes('airflow')) return 'ventilation'
  if (t.includes('light') || t.includes('lighting')) return 'lighting'
  if (t.includes('waste') || t.includes('litter') || t.includes('clean')) return 'cleaning'
  if (t.includes('reduce hens') || t.includes('overcrowd') || t.includes('density')) return 'density'
  if (t.includes('feed') || t.includes('feeder') || t.includes('water') || t.includes('drinker')) return 'feed_water'
  return 'general'
}

function parseGeminiSuggestionView(suggestion: string): GeminiSuggestionView | null {
  const trimmed = suggestion.trim()
  if (!trimmed) return null

  const priorityMatch = trimmed.match(/\[(Immediate|Today|This Week)\]/i)
  const zoneMatch = trimmed.match(/\[(Front|Left|Right|Top|Back|Overall)\]/i)

  const priority = (priorityMatch?.[1] ?? 'Today') as GeminiSuggestionView['priority']
  const zone = zoneMatch?.[1] ?? 'Overall'
  const [actionPart, whyPart] = trimmed.split(/\s*\|\s*Why:\s*/i)
  const actionText = (actionPart ?? '')
    .replace(/\[(Immediate|Today|This Week)\]/gi, '')
    .replace(/\[(Front|Left|Right|Top|Back|Overall)\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()

  const whyText = (whyPart ?? '').replace(/\s+/g, ' ').trim()
  const suggestionText = (whyText || actionText).trim()

  if (!suggestionText) return null
  return { priority, zone, suggestion: suggestionText }
}

export function MultiAngleAnalysis() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraVideoRef = useRef<HTMLVideoElement>(null)
  const cameraStreamRef = useRef<MediaStream | null>(null)
  const cameraShotsRef = useRef<SelectedImage[]>([])
  const [images, setImages] = useState<SelectedImage[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraShots, setCameraShots] = useState<SelectedImage[]>([])
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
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
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>([])
  const [nonFarmPopupOpen, setNonFarmPopupOpen] = useState(false)
  const [conf, setConf] = useState(0.2)
  const [iou, setIou] = useState(0.45)

  useEffect(() => {
    return () => {
      for (const image of images) {
        URL.revokeObjectURL(image.previewUrl)
      }
    }
  }, [images])

  useEffect(() => {
    if (!cameraOpen || !cameraStream || !cameraVideoRef.current) return

    const video = cameraVideoRef.current
    video.srcObject = cameraStream
    void video.play().catch(() => {
      setCameraError('Camera preview could not start. Please allow camera permission and retry.')
    })
  }, [cameraOpen, cameraStream])

  useEffect(() => {
    cameraStreamRef.current = cameraStream
  }, [cameraStream])

  useEffect(() => {
    cameraShotsRef.current = cameraShots
  }, [cameraShots])

  useEffect(() => {
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((track) => track.stop())
      }
      for (const shot of cameraShotsRef.current) {
        URL.revokeObjectURL(shot.previewUrl)
      }
    }
  }, [])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as ScanHistoryItem[]
      if (Array.isArray(parsed)) {
        setScanHistory(parsed.slice(0, 10))
      }
    } catch {
      setScanHistory([])
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(scanHistory.slice(0, 10)))
    } catch {
      // Ignore storage failures.
    }
  }, [scanHistory])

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
  const farmerActions = useMemo(
    () => buildFarmerActions(score, displayAlerts, actionSuggestions),
    [score, displayAlerts, actionSuggestions],
  )
  const farmerActionIntents = useMemo(
    () => new Set(farmerActions.map((item) => extractActionIntent(item.text))),
    [farmerActions],
  )
  const geminiSuggestionViews = useMemo(
    () => {
      const parsed = geminiSuggestions
        .map((item) => parseGeminiSuggestionView(item))
        .filter((item): item is GeminiSuggestionView => item !== null)

      const filtered = parsed
        .filter((item) => !farmerActionIntents.has(extractActionIntent(item.suggestion)))
        .filter((item) => {
          const suggestionKey = normalizeForCompare(item.suggestion)
          return !farmerActions.some((action) => {
            const actionKey = normalizeForCompare(action.text)
            return (
              suggestionKey === actionKey ||
              suggestionKey.includes(actionKey) ||
              actionKey.includes(suggestionKey)
            )
          })
        })

      // If filters remove everything, still show Gemini output so farmer can see AI suggestions.
      const visible = filtered.length > 0 ? filtered : parsed
      return visible.slice(0, 5)
    },
    [geminiSuggestions, farmerActions, farmerActionIntents],
  )
  const poultryConfirmed = score.overall > 0
  const uploadProgress = Math.round((uploadedCount / MAX_IMAGES) * 100)
  const scoreCondition = score.overall >= 80 ? 'Good' : score.overall >= 55 ? 'Moderate' : 'Poor'
  const scoreColor = score.overall >= 80 ? '#16A34A' : score.overall >= 55 ? '#F59E0B' : '#DC2626'
  const ringRadius = 58
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference - (score.overall / 100) * ringCircumference

  const zoneReports = useMemo(
    () =>
      labeledResults.map((image) => {
        const hens = countByAlias(image, 'hen', { minConfidence: 0.35 })
        const waste = countByAlias(image, 'waste', { minConfidence: 0.3 })
        const vent = countByAlias(image, 'ventilation', { minConfidence: 0.3 })
        const light = countByAlias(image, 'light', { minConfidence: 0.3 })
        const issues: string[] = []

        if (waste > 0) issues.push('Waste detected')
        if (hens >= 3 && vent === 0) issues.push('Airflow poor')
        if (hens >= 3 && light === 0) issues.push('Lighting low')
        if (hens >= 20) issues.push('Bird count high')

        const status = issues.length >= 2 ? 'Poor' : issues.length === 1 ? 'Moderate' : 'Good'
        return {
          label: image.label,
          hens,
          waste,
          vent,
          light,
          issues,
          status,
        }
      }),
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

  const resetScanOutputs = () => {
    setScanError(null)
    setInsightError(null)
    setScanData(null)
    setWeatherAlerts([])
    setWeatherSnapshot(null)
    setGeminiSuggestions([])
    setGeminiSource(null)
    setGeminiResolvedModel(null)
  }

  const clearAllFields = () => {
    for (const image of images) {
      URL.revokeObjectURL(image.previewUrl)
    }
    setImages([])
    clearCameraShots(true)
    setNonFarmPopupOpen(false)
    resetScanOutputs()
  }

  const retakeAllPhotos = () => {
    clearAllFields()
    setPickerOpen(true)
  }

  const openPicker = () => {
    if (images.length >= MAX_IMAGES) {
      setScanError(`Maximum ${MAX_IMAGES} photos allowed.`)
      return
    }
    setScanError(null)
    setPickerOpen(true)
  }

  const stopCameraStream = (stream?: MediaStream | null) => {
    const active = stream ?? cameraStream
    if (!active) return
    active.getTracks().forEach((track) => track.stop())
    setCameraStream(null)
  }

  const clearCameraShots = (revoke = true) => {
    if (revoke) {
      for (const shot of cameraShots) {
        URL.revokeObjectURL(shot.previewUrl)
      }
    }
    setCameraShots([])
  }

  const closeCamera = (options: { revokeShots?: boolean } = {}) => {
    const { revokeShots = true } = options
    stopCameraStream()
    clearCameraShots(revokeShots)
    setCameraError(null)
    setCameraOpen(false)
  }

  const openCamera = async () => {
    setPickerOpen(false)
    setCameraError(null)
    if (images.length >= MAX_IMAGES) {
      setScanError(`Maximum ${MAX_IMAGES} photos allowed.`)
      return
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const message = 'Camera is not supported in this browser. Use Select from Device.'
      setCameraError(message)
      setScanError(message)
      return
    }

    try {
      stopCameraStream()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      setCameraStream(stream)
      setCameraShots([])
      setCameraOpen(true)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to access camera.'
      setCameraError(`Camera access failed: ${message}`)
      setScanError(`Camera access failed: ${message}`)
    }
  }

  const openDevicePicker = () => {
    setPickerOpen(false)
    fileInputRef.current?.click()
  }

  const capturePhoto = () => {
    if (!cameraVideoRef.current) return
    const remainingSlots = MAX_IMAGES - images.length - cameraShots.length
    if (remainingSlots <= 0) {
      setCameraError(`You can only keep up to ${MAX_IMAGES} photos.`)
      return
    }

    const video = cameraVideoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720
    const context = canvas.getContext('2d')
    if (!context) {
      setCameraError('Photo capture failed. Please retry.')
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Photo capture failed. Please retry.')
          return
        }
        const now = Date.now()
        const file = new File([blob], `camera-${now}.jpg`, { type: 'image/jpeg', lastModified: now })
        const key = `${file.name}-${file.size}-${file.lastModified}`
        setCameraShots((prev) => [
          ...prev,
          {
            id: key,
            file,
            previewUrl: URL.createObjectURL(file),
          },
        ])
      },
      'image/jpeg',
      0.92,
    )
  }

  const removeCameraShot = (id: string) => {
    setCameraShots((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((item) => item.id !== id)
    })
  }

  const useCameraPhotos = () => {
    if (cameraShots.length === 0) {
      setCameraError('Capture at least one photo before using.')
      return
    }

    setImages((prev) => {
      const existing = new Set(prev.map((img) => `${img.file.name}-${img.file.size}-${img.file.lastModified}`))
      const next = [...prev]
      for (const shot of cameraShots) {
        if (next.length >= MAX_IMAGES) break
        const key = `${shot.file.name}-${shot.file.size}-${shot.file.lastModified}`
        if (existing.has(key)) continue
        existing.add(key)
        next.push(shot)
      }
      return next
    })
    closeCamera({ revokeShots: false })
  }

  const pushScanHistory = (item: Omit<ScanHistoryItem, 'id' | 'createdAt'>) => {
    const historyItem: ScanHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      ...item,
    }
    setScanHistory((prev) => [historyItem, ...prev].slice(0, 10))
  }

  const handleNonFarmPopupOk = () => {
    setNonFarmPopupOpen(false)
    clearAllFields()
  }

  const handleScan = async () => {
    setScanError(null)
    setInsightError(null)
    setGeminiSource(null)
    setGeminiResolvedModel(null)
    setNonFarmPopupOpen(false)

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
      const poultryDetected = derivedScore.overall > 0

      pushScanHistory({
        location,
        imageCount: preparedInputs.length,
        poultryDetected,
        overallScore: derivedScore.overall,
      })

      if (!poultryDetected) {
        setWeatherAlerts(['Poultry farm not confirmed from uploaded images. Please upload proper poultry farm photos.'])
        setWeatherSnapshot(null)
        setGeminiSuggestions([])
        setNonFarmPopupOpen(true)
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 bg-[#F8F5F0]">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[20px] bg-gradient-to-r from-[#14532D] to-[#16A34A] text-white p-6 shadow-[0_12px_30px_rgba(20,83,45,0.22)]"
      >
        <p className="text-xs uppercase tracking-[0.16em] text-white/85">PashuMitra</p>
        <h1 className="mt-2 text-2xl md:text-3xl font-bold">Smart Poultry Farm Analysis</h1>
        <p className="mt-2 text-sm text-white/90">Upload farm photos, scan, and get easy action steps.</p>
      </motion.div>

      <section className="mt-6 rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#14532D]">1. Upload Farm Photos</h2>
            <p className="text-sm text-[#14532D]/70 mt-1">Front View, Left, Right, Top, Back</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#166534] border border-[#86EFAC]">
              {uploadedCount}/{MAX_IMAGES}
            </span>
            <button
              type="button"
              onClick={openPicker}
              className="px-4 py-2 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
            >
              Upload
            </button>
            <button
              type="button"
              onClick={handleScan}
              className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0f3f23] transition-colors"
            >
              {isScanning ? 'Scanning...' : 'Scan Farm'}
            </button>
            {uploadedCount >= MAX_IMAGES && (
              <>
                <button
                  type="button"
                  onClick={retakeAllPhotos}
                  className="px-4 py-2 rounded-xl border border-[#14532D]/30 text-[#14532D] text-sm font-semibold hover:bg-[#F8F5F0] transition-colors"
                >
                  Retake
                </button>
                <button
                  type="button"
                  onClick={clearAllFields}
                  className="px-4 py-2 rounded-xl border border-[#DC2626]/30 text-[#B91C1C] text-sm font-semibold hover:bg-[#FEF2F2] transition-colors"
                >
                  Clear
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#14532D]">
            <span>Upload Progress</span>
            <span>{Math.round((uploadedCount / MAX_IMAGES) * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#E8E1D8]">
            <div
              className="h-2 rounded-full bg-[#16A34A] transition-all duration-300"
              style={{ width: `${Math.round((uploadedCount / MAX_IMAGES) * 100)}%` }}
            />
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

        {pickerOpen && (
          <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-md rounded-[20px] bg-white border border-[#E5DED5] shadow-[0_20px_40px_rgba(15,23,42,0.24)] p-5">
              <h3 className="text-lg font-semibold text-[#14532D]">Add Farm Photos</h3>
              <p className="mt-1 text-sm text-[#14532D]/70">
                Choose camera or device gallery. You can upload up to {MAX_IMAGES} images.
              </p>
              <p className="mt-1 text-xs text-[#14532D]/60">
                Tip: If camera allows one photo at a time, tap Add Photos again to capture next photo.
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={openCamera}
                  className="rounded-xl border border-[#16A34A]/30 bg-[#ECFDF3] px-4 py-3 text-sm font-semibold text-[#14532D] hover:bg-[#D9FBE8]"
                >
                  📷 Open Camera
                </button>
                <button
                  type="button"
                  onClick={openDevicePicker}
                  className="rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#15803D]"
                >
                  🖼️ Select from Device
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="mt-3 w-full rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm text-[#14532D] hover:bg-[#F8F5F0]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {cameraOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-3xl rounded-[20px] bg-white border border-[#E5DED5] shadow-[0_20px_40px_rgba(15,23,42,0.24)] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-[#14532D]">Camera Capture</h3>
                  <p className="text-sm text-[#14532D]/70">
                    Capture up to {MAX_IMAGES - images.length} photos, then click Use Photos.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#166534] border border-[#86EFAC]">
                  Captured {cameraShots.length}
                </span>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-[#D6CCC2] bg-black">
                <video ref={cameraVideoRef} autoPlay playsInline muted className="w-full h-[300px] sm:h-[380px] object-cover" />
              </div>

              {cameraError && (
                <p className="mt-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] text-sm px-3 py-2">
                  {cameraError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="rounded-xl bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#15803D]"
                >
                  Capture
                </button>
                <button
                  type="button"
                  onClick={useCameraPhotos}
                  className="rounded-xl bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f3f23]"
                >
                  Use Photos
                </button>
                <button
                  type="button"
                  onClick={() => closeCamera()}
                  className="rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm text-[#14532D] hover:bg-[#F8F5F0]"
                >
                  Cancel
                </button>
              </div>

              {cameraShots.length > 0 && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {cameraShots.map((shot) => (
                    <div key={shot.id} className="rounded-xl border border-[#E5DED5] bg-[#FCFAF6] overflow-hidden">
                      <img src={shot.previewUrl} alt={shot.file.name} className="h-24 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeCameraShot(shot.id)}
                        className="w-full border-t border-[#E5DED5] px-2 py-1 text-xs text-[#DC2626] hover:bg-[#FEF2F2]"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 rounded-2xl border border-[#D6CCC2] p-4 bg-[#FCFAF6]">
          <label className="text-sm font-medium text-[#14532D]">Location</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-2 w-full rounded-xl border border-[#D6CCC2] px-3 py-2 text-sm text-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30"
            placeholder="e.g. Pune, Maharashtra"
          />
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {images.map((image, index) => (
            <div key={image.id} className="group rounded-[16px] border border-[#E5DED5] bg-white overflow-hidden shadow-sm">
              <div className="aspect-[4/3] bg-[#F4EEE5] overflow-hidden">
                <img src={image.previewUrl} alt={image.file.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
              </div>
              <div className="p-3">
                <p className="text-xs font-semibold text-[#14532D]">📍 {angleInputs[index]?.label ?? `Photo ${index + 1}`}</p>
                <p className="text-xs text-[#14532D]/70 truncate mt-1">{image.file.name}</p>
                <button
                  type="button"
                  onClick={() => removeImage(image.id)}
                  className="mt-2 text-xs text-[#DC2626] hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {Array.from({ length: Math.max(0, MAX_IMAGES - images.length) }).map((_, idx) => (
            <div key={`empty-${idx}`} className="rounded-[16px] border-2 border-dashed border-[#D6CCC2] bg-[#FCFAF6] p-4 text-center text-sm text-[#14532D]/60">
              ⬆️ Empty
            </div>
          ))}
        </div>

        {scanError && (
          <p className="mt-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] text-sm px-3 py-2">{scanError}</p>
        )}
      </section>

      <section className="mt-6 rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#14532D]">Scan History</h2>
          {scanHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setScanHistory([])}
              className="rounded-xl border border-[#DC2626]/30 px-3 py-1 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              Clear History
            </button>
          )}
        </div>
        {scanHistory.length === 0 ? (
          <p className="mt-3 text-sm text-[#14532D]/70">No scans saved yet.</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {scanHistory.map((item) => (
              <div key={item.id} className="rounded-xl border border-[#E5DED5] bg-[#FCFAF6] p-3 text-sm text-[#14532D]">
                <p className="font-semibold">
                  {item.poultryDetected ? 'Poultry detected' : 'Not poultry image'}
                </p>
                <p className="text-xs text-[#14532D]/70 mt-1">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
                <p className="mt-1">Location: {item.location}</p>
                <p>Photos: {item.imageCount} | Score: {item.overallScore}/100</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
        {isScanning && (
          <div className="mb-4 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3] p-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg">🔍</span>
              <div>
                <p className="font-semibold text-[#166534]">Analyzing your farm...</p>
                <p className="text-sm text-[#166534]/80">Checking birds, waste, airflow, and lighting.</p>
              </div>
            </div>
            <div className="mt-3 h-2 rounded-full bg-[#D1FAE5] overflow-hidden">
              <div className="h-full w-1/3 rounded-full bg-[#16A34A] animate-[pulse_1.2s_ease-in-out_infinite]" />
            </div>
          </div>
        )}
        <h2 className="text-lg font-semibold text-[#14532D]">2. Scan Status</h2>
        {!scanData ? (
          <p className="mt-3 text-sm text-[#14532D]/70">Upload photos and tap Scan Farm.</p>
        ) : poultryConfirmed ? (
          <div className="mt-3 rounded-2xl border border-[#86EFAC] bg-[#ECFDF3] px-4 py-3 text-[#166534] text-sm">
            <p className="font-semibold">Farm Scan Completed</p>
            <p className="mt-1">Farm details found. Follow the steps below.</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#14532D]/70">Awaiting valid poultry farm images.</p>
        )}
      </section>

      <section className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
          <h2 className="text-lg font-semibold text-[#14532D]">3. What To Do Now</h2>
          {!scanData ? (
            <p className="mt-4 text-sm text-[#14532D]/70">Run scan to get action checklist.</p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="space-y-3">
                <div className="rounded-[16px] border border-[#E5DED5] p-4 bg-white">
                  {!scanData ? (
                    <p className="text-sm text-[#14532D]/70">Run scan to get action checklist.</p>
                  ) : (
                    <ul className="space-y-2 text-sm text-[#14532D]/90">
                      {farmerActions.map((item, index) => (
                        <li key={`${item.priority}-${index}`} className="rounded-xl bg-[#FCFAF6] border border-[#E5DED5] px-3 py-2">
                          <span className="mr-2">
                            {item.priority === 'Immediate' ? '❌' : item.priority === 'Today' ? '⚠️' : '✔️'}
                          </span>
                          {item.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
          <h2 className="text-lg font-semibold text-[#14532D]">4. Farm Health Score</h2>
          <div className="mt-4 flex justify-center">
            <div className="relative h-40 w-40">
              <svg viewBox="0 0 140 140" className="h-40 w-40 -rotate-90">
                <circle cx="70" cy="70" r={ringRadius} fill="none" stroke="#E8E1D8" strokeWidth="12" />
                <circle
                  cx="70"
                  cy="70"
                  r={ringRadius}
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <p className="text-3xl font-bold text-[#14532D]">{score.overall}/100</p>
                <p className="text-xs font-semibold" style={{ color: scoreColor }}>
                  Farm Condition: {scoreCondition}
                </p>
              </div>
            </div>
          </div>
          {!poultryConfirmed ? (
            <p className="mt-4 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FCA5A5] rounded-lg px-3 py-2">
              Score will appear after valid poultry farm images are scanned.
            </p>
          ) : (
            <div className="mt-4 space-y-1 text-sm text-[#14532D]/85">
              <p>Cleanliness: <strong>{score.cleanliness}</strong></p>
              <p>Density: <strong>{score.density}</strong></p>
              <p>Ventilation: <strong>{score.ventilation}</strong></p>
              <p>Lighting: <strong>{score.lighting}</strong></p>
              <p>Space usage: <strong>{score.spaceUsage}</strong></p>
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
        <h2 className="text-lg font-semibold text-[#14532D]">6. Smart Notifications</h2>
        {!scanData ? (
          <p className="mt-3 text-sm text-[#14532D]/70">Run scan to view alerts.</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {displayAlerts.map((alert) => {
              const lower = alert.toLowerCase()
              const danger = lower.includes('weak') || lower.includes('high') || lower.includes('overcrowd')
              return (
                <div
                  key={alert}
                  className={`rounded-xl border p-3 text-sm ${
                    danger
                      ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]'
                      : 'bg-[#FFFBEB] border-[#FCD34D] text-[#B45309]'
                  }`}
                >
                  <p>{danger ? '🔴' : '🟠'} {alert}</p>
                </div>
              )
            })}
          </div>
        )}
        {weatherSnapshot && (
          <p className="mt-3 text-xs text-[#14532D]/75">
            Weather: {weatherSnapshot.temperatureC.toFixed(1)}C, Humidity {weatherSnapshot.humidity.toFixed(0)}%, Wind {weatherSnapshot.windKph.toFixed(1)} km/h
          </p>
        )}
      </section>

      <section className="mt-6 rounded-[20px] bg-white p-5 shadow-[0_8px_24px_rgba(20,23,28,0.08)] mb-6">
        <h2 className="text-lg font-semibold text-[#14532D]">7. AI Suggestions</h2>
        {geminiSource === 'fallback' ? <p className="mt-2 text-xs text-[#B45309]">Using safe local tips right now.</p> : null}
        {!scanData ? (
          <p className="mt-3 text-sm text-[#14532D]/70">Scan to get AI suggestions.</p>
        ) : geminiSuggestionViews.length === 0 ? (
          <p className="mt-3 text-sm text-[#14532D]/70">No extra suggestions right now.</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {geminiSuggestionViews.map((item, index) => {
              return (
                <div
                  key={`${index}-${item.zone}-${item.suggestion}`}
                  className="rounded-[16px] border border-[#E5DED5] bg-[#FCFAF6] px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#14532D]">📌 {item.zone}</p>
                    <span className="inline-flex items-center rounded-full border border-[#D6CCC2] bg-white px-2 py-0.5 text-[11px] font-semibold uppercase text-[#14532D]">
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#14532D]/85">{item.suggestion}</p>
                </div>
              )
            })}
          </div>
        )}
        {insightError && (
          <p className="mt-3 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-sm px-3 py-2">
            {insightError}
          </p>
        )}
      </section>
      {nonFarmPopupOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[20px] border border-[#FCA5A5] bg-white p-5 shadow-[0_20px_40px_rgba(15,23,42,0.24)]">
            <h3 className="text-lg font-semibold text-[#B91C1C]">Poultry farm not detected</h3>
            <p className="mt-2 text-sm text-[#7F1D1D]">
              These images do not look like a poultry farm for this model. Press OK to clear all fields and upload fresh farm photos.
            </p>
            <button
              type="button"
              onClick={handleNonFarmPopupOk}
              className="mt-4 w-full rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}




