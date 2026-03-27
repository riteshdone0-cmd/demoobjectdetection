import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { analyzeWithYolo, type YoloAnalyzeResponse, type YoloImageResult } from '../services/yolo'
import { fetchGeminiVisionSuggestions, fetchWeatherInsights } from '../services/insights'
import { useAuth } from '../contexts/AuthContext'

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

type FarmEvidence = {
  totalHens: number
  totalWaste: number
  totalFeeders: number
  totalVentilation: number
  totalLights: number
  zonesWithHens: number
  zonesWithWaste: number
  henZonesWithoutFeeders: number
  henZonesWithoutVentilation: number
  henZonesWithoutLights: number
  poultryConfirmed: boolean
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
  reason?: string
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

type ModuleLang = 'en' | 'hi' | 'mr' | 'ur'

const angleInputs: AngleInput[] = [
  { id: 'front', label: 'Front View' },
  { id: 'left', label: 'Left Side' },
  { id: 'right', label: 'Right Side' },
  { id: 'top', label: 'Top or Wide View' },
  { id: 'back', label: 'Back View' },
]

const MAX_IMAGES = 5
const HISTORY_KEY = 'pashumitra_scan_history_v1'
const MODULE_LANG_KEY = 'pashumitra-module-lang'

const MODULE_TEXT: Record<ModuleLang, Record<string, string>> = {
  en: {
    pageTitle: 'Smart Poultry Farm Analysis',
    pageSubtitle: 'Upload farm photos, scan, and get easy action steps.',
    langLabel: 'Language',
    uploadTitle: '1. Upload Farm Photos',
    uploadSubtitle: 'Front View, Left, Right, Top, Back',
    upload: 'Upload',
    scanFarm: 'Scan Farm',
    scanning: 'Scanning...',
    retake: 'Retake',
    clear: 'Clear',
    progress: 'Upload Progress',
    addPhotos: 'Add Farm Photos',
    chooseSource: 'Choose camera or device gallery. You can upload up to 5 images.',
    tipCamera: 'Tip: If camera allows one photo at a time, tap Add Photos again for the next photo.',
    openCamera: 'Open Camera',
    selectDevice: 'Select from Device',
    cancel: 'Cancel',
    cameraCapture: 'Camera Capture',
    captureHint: 'Capture up to remaining photos, then click Use Photos.',
    captured: 'Captured',
    capture: 'Capture',
    usePhotos: 'Use Photos',
    location: 'Location',
    empty: 'Empty',
    scanStatus: '2. Scan Status',
    uploadAndScan: 'Upload photos and tap Scan Farm.',
    farmScanDone: 'Farm Scan Completed',
    farmScanDoneSub: 'Farm details found. Follow the steps below.',
    waitingValid: 'Awaiting valid poultry farm images.',
    whatToDo: '3. What To Do Now',
    runScanChecklist: 'Run scan to get action checklist.',
    healthScore: '4. Farm Health Score',
    farmCondition: 'Farm Condition',
    scorePending: 'Score will appear after valid poultry farm images are scanned.',
    cleanliness: 'Cleanliness',
    density: 'Density',
    ventilation: 'Ventilation',
    lighting: 'Lighting',
    spaceUsage: 'Space usage',
    notifications: '6. Smart Notifications',
    runScanAlerts: 'Run scan to view alerts.',
    aiSuggestions: '7. Suggestions',
    usingFallback: 'Using safe local tips right now.',
    scanForAi: 'Scan to get suggestions.',
    noExtraSuggestions: 'No extra suggestions right now.',
    noActionFallbackTitle: 'Farm looks stable right now.',
    noActionFallbackBody: 'Continue daily checks: clean water, dry litter, and steady airflow.',
    noAiFallbackTitle: 'No urgent suggestions right now.',
    noAiFallbackBody: 'Maintain routine monitoring and re-scan if weather or bird behavior changes.',
    scanHistory: 'Scan History',
    clearHistory: 'Clear History',
    noScans: 'No scans saved yet.',
    poultryDetected: 'Poultry detected',
    notPoultryImage: 'Not poultry image',
    photos: 'Photos',
    score: 'Score',
    popupTitle: 'Poultry farm not detected',
    popupDesc: 'These images do not look like a poultry farm for this model. Press OK to clear all fields and upload fresh farm photos.',
    ok: 'OK',
  },
  hi: {
    pageTitle: 'स्मार्ट पोल्ट्री फार्म विश्लेषण',
    pageSubtitle: 'फार्म फोटो अपलोड करें, स्कैन करें और आसान सुझाव पाएं।',
    langLabel: 'भाषा',
    uploadTitle: '1. फार्म फोटो अपलोड करें',
    uploadSubtitle: 'फ्रंट, लेफ्ट, राइट, टॉप, बैक',
    upload: 'अपलोड',
    scanFarm: 'स्कैन करें',
    scanning: 'स्कैन हो रहा है...',
    retake: 'फिर से लें',
    clear: 'साफ करें',
    progress: 'अपलोड प्रगति',
    addPhotos: 'फार्म फोटो जोड़ें',
    chooseSource: 'कैमरा या डिवाइस गैलरी चुनें।',
    tipCamera: 'कैमरा एक-एक फोटो ले तो फिर से Add Photos दबाएं।',
    openCamera: 'कैमरा खोलें',
    selectDevice: 'डिवाइस से चुनें',
    cancel: 'रद्द करें',
    cameraCapture: 'कैमरा कैप्चर',
    captureHint: 'बाकी फोटो कैप्चर करें, फिर Use Photos दबाएं।',
    captured: 'कैप्चर',
    capture: 'कैप्चर',
    usePhotos: 'फोटो उपयोग करें',
    location: 'स्थान',
    empty: 'खाली',
    scanStatus: '2. स्कैन स्थिति',
    uploadAndScan: 'फोटो अपलोड करें और Scan Farm दबाएं।',
    farmScanDone: 'फार्म स्कैन पूरा',
    farmScanDoneSub: 'फार्म जानकारी मिली। नीचे दिए कदम अपनाएं।',
    waitingValid: 'मान्य पोल्ट्री फार्म फोटो का इंतजार है।',
    whatToDo: '3. अब क्या करें',
    runScanChecklist: 'चेकलिस्ट के लिए स्कैन चलाएं।',
    healthScore: '4. फार्म हेल्थ स्कोर',
    farmCondition: 'फार्म स्थिति',
    scorePending: 'मान्य पोल्ट्री फोटो स्कैन होने पर स्कोर दिखेगा।',
    cleanliness: 'सफाई',
    density: 'घनत्व',
    ventilation: 'वेंटिलेशन',
    lighting: 'रोशनी',
    spaceUsage: 'स्थान उपयोग',
    notifications: '6. स्मार्ट नोटिफिकेशन',
    runScanAlerts: 'अलर्ट देखने के लिए स्कैन चलाएं।',
    aiSuggestions: '7. सुझाव',
    usingFallback: 'अभी सुरक्षित लोकल सुझाव उपयोग हो रहे हैं।',
    scanForAi: 'सुझाव के लिए स्कैन करें।',
    noExtraSuggestions: 'अभी अतिरिक्त सुझाव नहीं हैं।',
    scanHistory: 'स्कैन इतिहास',
    clearHistory: 'इतिहास साफ करें',
    noScans: 'अभी कोई स्कैन सेव नहीं है।',
    poultryDetected: 'पोल्ट्री मिली',
    notPoultryImage: 'पोल्ट्री फोटो नहीं',
    photos: 'फोटो',
    score: 'स्कोर',
    popupTitle: 'पोल्ट्री फार्म नहीं मिला',
    popupDesc: 'ये फोटो पोल्ट्री फार्म जैसे नहीं दिख रहे। OK दबाकर सब साफ करें और नए फोटो अपलोड करें।',
    ok: 'ठीक है',
  },
  mr: {
    pageTitle: 'स्मार्ट पोल्ट्री फार्म विश्लेषण',
    pageSubtitle: 'फार्म फोटो अपलोड करा, स्कॅन करा आणि सोपे मार्गदर्शन मिळवा.',
    langLabel: 'भाषा',
    uploadTitle: '1. फार्म फोटो अपलोड करा',
    uploadSubtitle: 'फ्रंट, लेफ्ट, राइट, टॉप, बॅक',
    upload: 'अपलोड',
    scanFarm: 'स्कॅन करा',
    scanning: 'स्कॅन सुरू आहे...',
    retake: 'पुन्हा घ्या',
    clear: 'क्लिअर',
    progress: 'अपलोड प्रगती',
    addPhotos: 'फार्म फोटो जोडा',
    chooseSource: 'कॅमेरा किंवा डिव्हाइस गॅलरी निवडा.',
    tipCamera: 'कॅमेरा एकावेळी एक फोटो घेत असेल तर पुन्हा Add Photos दाबा.',
    openCamera: 'कॅमेरा उघडा',
    selectDevice: 'डिव्हाइस मधून निवडा',
    cancel: 'रद्द करा',
    cameraCapture: 'कॅमेरा कॅप्चर',
    captureHint: 'उरलेले फोटो कॅप्चर करा, नंतर Use Photos दाबा.',
    captured: 'कॅप्चर',
    capture: 'कॅप्चर',
    usePhotos: 'फोटो वापरा',
    location: 'स्थान',
    empty: 'रिकामे',
    scanStatus: '2. स्कॅन स्थिती',
    uploadAndScan: 'फोटो अपलोड करा आणि Scan Farm दाबा.',
    farmScanDone: 'फार्म स्कॅन पूर्ण',
    farmScanDoneSub: 'फार्म माहिती सापडली. खालील पावले घ्या.',
    waitingValid: 'वैध पोल्ट्री फार्म फोटोची प्रतीक्षा आहे.',
    whatToDo: '3. आता काय करावे',
    runScanChecklist: 'चेकलिस्टसाठी स्कॅन चालवा.',
    healthScore: '4. फार्म हेल्थ स्कोर',
    farmCondition: 'फार्म स्थिती',
    scorePending: 'वैध पोल्ट्री फोटो स्कॅन झाल्यावर स्कोर दिसेल.',
    cleanliness: 'स्वच्छता',
    density: 'घनता',
    ventilation: 'हवेशीरपणा',
    lighting: 'प्रकाश',
    spaceUsage: 'जागेचा वापर',
    notifications: '6. स्मार्ट सूचना',
    runScanAlerts: 'अलर्ट पाहण्यासाठी स्कॅन चालवा.',
    aiSuggestions: '7. सूचना',
    usingFallback: 'सध्या सुरक्षित लोकल सूचना वापरल्या जात आहेत.',
    scanForAi: 'सूचनांसाठी स्कॅन करा.',
    noExtraSuggestions: 'सध्या अतिरिक्त सूचना नाहीत.',
    scanHistory: 'स्कॅन इतिहास',
    clearHistory: 'इतिहास साफ करा',
    noScans: 'अजून स्कॅन सेव नाही.',
    poultryDetected: 'पोल्ट्री आढळली',
    notPoultryImage: 'पोल्ट्री फोटो नाही',
    photos: 'फोटो',
    score: 'स्कोर',
    popupTitle: 'पोल्ट्री फार्म आढळला नाही',
    popupDesc: 'हे फोटो पोल्ट्री फार्मसारखे दिसत नाहीत. OK दाबून सर्व साफ करा आणि नवीन फोटो अपलोड करा.',
    ok: 'ठीक',
  },
  ur: {
    pageTitle: 'سمارٹ پولٹری فارم تجزیہ',
    pageSubtitle: 'فارم تصاویر اپ لوڈ کریں، اسکین کریں اور آسان مشورے حاصل کریں۔',
    langLabel: 'زبان',
    uploadTitle: '1. فارم تصاویر اپ لوڈ کریں',
    uploadSubtitle: 'فرنٹ، لیفٹ، رائٹ، ٹاپ، بیک',
    upload: 'اپ لوڈ',
    scanFarm: 'اسکین کریں',
    scanning: 'اسکین ہو رہا ہے...',
    retake: 'دوبارہ لیں',
    clear: 'صاف کریں',
    progress: 'اپ لوڈ پیش رفت',
    addPhotos: 'فارم تصاویر شامل کریں',
    chooseSource: 'کیمرہ یا ڈیوائس گیلری منتخب کریں۔',
    tipCamera: 'اگر کیمرہ ایک وقت میں ایک تصویر لے تو دوبارہ Add Photos دبائیں۔',
    openCamera: 'کیمرہ کھولیں',
    selectDevice: 'ڈیوائس سے منتخب کریں',
    cancel: 'منسوخ',
    cameraCapture: 'کیمرہ کیپچر',
    captureHint: 'باقی تصاویر لیں، پھر Use Photos دبائیں۔',
    captured: 'کیپچر',
    capture: 'کیپچر',
    usePhotos: 'تصاویر استعمال کریں',
    location: 'مقام',
    empty: 'خالی',
    scanStatus: '2. اسکین اسٹیٹس',
    uploadAndScan: 'تصاویر اپ لوڈ کریں اور Scan Farm دبائیں۔',
    farmScanDone: 'فارم اسکین مکمل',
    farmScanDoneSub: 'فارم کی تفصیل مل گئی۔ نیچے دیے گئے اقدامات کریں۔',
    waitingValid: 'درست پولٹری فارم تصاویر کا انتظار ہے۔',
    whatToDo: '3. اب کیا کریں',
    runScanChecklist: 'چیک لسٹ کے لیے اسکین چلائیں۔',
    healthScore: '4. فارم ہیلتھ اسکور',
    farmCondition: 'فارم حالت',
    scorePending: 'درست پولٹری تصاویر اسکین ہونے پر اسکور دکھے گا۔',
    cleanliness: 'صفائی',
    density: 'گنجائش',
    ventilation: 'ہوا داری',
    lighting: 'روشنی',
    spaceUsage: 'جگہ کا استعمال',
    notifications: '6. اسمارٹ نوٹیفکیشن',
    runScanAlerts: 'الرٹس دیکھنے کے لیے اسکین چلائیں۔',
    aiSuggestions: '7. مشورے',
    usingFallback: 'اس وقت محفوظ لوکل مشورے استعمال ہو رہے ہیں۔',
    scanForAi: 'مشوروں کے لیے اسکین کریں۔',
    noExtraSuggestions: 'فی الحال اضافی مشورے نہیں ہیں۔',
    scanHistory: 'اسکین ہسٹری',
    clearHistory: 'ہسٹری صاف کریں',
    noScans: 'ابھی کوئی اسکین محفوظ نہیں۔',
    poultryDetected: 'پولٹری ملی',
    notPoultryImage: 'پولٹری تصویر نہیں',
    photos: 'تصاویر',
    score: 'اسکور',
    popupTitle: 'پولٹری فارم نہیں ملا',
    popupDesc: 'یہ تصاویر پولٹری فارم جیسی نہیں لگ رہیں۔ OK دبائیں، سب صاف کریں اور نئی تصاویر اپ لوڈ کریں۔',
    ok: 'ٹھیک ہے',
  },
}

const CLASS_ALIASES = {
  hen: ['hen', 'chicken', 'bird', 'broiler', 'layer', 'poultry', 'chick', 'rooster', 'cock', 'pullet', 'cockerel'],
  waste: ['waste', 'manure', 'litter', 'garbage', 'dirty'],
  feeder: ['feeder', 'feed_tray', 'feed_line', 'feed', 'feeding_trough', 'feed_pan', 'feedline', 'feeding'],
  ventilation: ['fan', 'window', 'vent', 'exhaust', 'ventilation_fan', 'exhaust_fan', 'inlet_curtain', 'cooler'],
  light: ['light', 'bulb', 'lamp', 'led', 'dark', 'lighting_system', 'heating_lamp', 'brooder', 'emergency_light'],
}

const FARM_CONTEXT_KEYWORDS = [
  ...CLASS_ALIASES.hen,
  ...CLASS_ALIASES.feeder,
  ...CLASS_ALIASES.ventilation,
  ...CLASS_ALIASES.light,
  ...CLASS_ALIASES.waste,
  'poultry_house',
  'open_sided_house',
  'closed_house',
  'chicken_coop',
  'coop',
  'drinker',
  'nipple_drinker',
  'bell_drinker',
  'cup_drinker',
  'drinker_line',
  'water_tank',
  'water_pipe',
  'biosecurity',
  'sanitation',
]

function matchesAlias(className: string, keywords: string[]): boolean {
  const normalized = className
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[-\s]+/g, '_')
  return keywords.some((keyword) => {
    const key = keyword
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase()
      .replace(/[-\s]+/g, '_')
    return normalized === key || normalized.includes(key)
  })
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
  const hasHenSignal = countByAlias(image, 'hen', { minConfidence: 0 }) > 0
  const hasAnyFarmClass = image.detections.some(
    (d) => d.confidence >= 0 && matchesAlias(d.className, FARM_CONTEXT_KEYWORDS),
  )
  return (
    hasHenSignal ||
    hasAnyFarmClass ||
    countByAlias(image, 'waste', { minConfidence: 0 }) > 0 ||
    countByAlias(image, 'feeder', { minConfidence: 0 }) > 0 ||
    countByAlias(image, 'ventilation', { minConfidence: 0 }) > 0 ||
    countByAlias(image, 'light', { minConfidence: 0 }) > 0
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

function collectFarmEvidence(results: LabeledImageResult[]): FarmEvidence {
  const totals = results.reduce(
    (acc, image) => {
      const hens = countByAlias(image, 'hen', { minConfidence: 0.2 })
      const waste = countByAlias(image, 'waste', { minConfidence: 0.2 })
      const feeders = countByAlias(image, 'feeder', { minConfidence: 0.2 })
      const vents = countByAlias(image, 'ventilation', { minConfidence: 0.2 })
      const lights = countByAlias(image, 'light', { minConfidence: 0.2 })

      acc.totalHens += hens
      acc.totalWaste += waste
      acc.totalFeeders += feeders
      acc.totalVentilation += vents
      acc.totalLights += lights
      if (hens > 0) acc.zonesWithHens += 1
      if (waste > 0) acc.zonesWithWaste += 1
      if (hens > 0 && feeders === 0) acc.henZonesWithoutFeeders += 1
      if (hens > 0 && vents === 0) acc.henZonesWithoutVentilation += 1
      if (hens > 0 && lights === 0) acc.henZonesWithoutLights += 1
      return acc
    },
    {
      totalHens: 0,
      totalWaste: 0,
      totalFeeders: 0,
      totalVentilation: 0,
      totalLights: 0,
      zonesWithHens: 0,
      zonesWithWaste: 0,
      henZonesWithoutFeeders: 0,
      henZonesWithoutVentilation: 0,
      henZonesWithoutLights: 0,
    },
  )

  const poultryConfirmed = results.some((image) => hasFarmSignals(image))

  return {
    ...totals,
    poultryConfirmed,
  }
}

function buildActionSuggestions(findings: ZoneFinding[], evidence: FarmEvidence, results: LabeledImageResult[]): string[] {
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

  // Per-image farm setup gaps (hens present but missing key infra in that same image/zone)
  for (const image of results) {
    if (!isFarmImage(image)) continue
    const hens = countByAlias(image, 'hen', { minConfidence: 0.2 })
    if (hens <= 0) continue
    const feeders = countByAlias(image, 'feeder', { minConfidence: 0.2 })
    const vents = countByAlias(image, 'ventilation', { minConfidence: 0.2 })
    const lights = countByAlias(image, 'light', { minConfidence: 0.2 })
    const zone = normalizeZone(image.label)

    if (vents === 0) suggestions.push(`Add exhaust fan or open side vents in ${zone}`)
    if (lights === 0) suggestions.push(`Add shed lights in ${zone} to improve bird activity`)
    if (feeders === 0) suggestions.push(`Add enough feeders and drinkers in ${zone}`)
  }

  if (suggestions.length === 0 && evidence.totalWaste > 0) {
    suggestions.push(`Waste signals found in ${evidence.zonesWithWaste} zone(s); remove wet litter and sanitize those areas`)
  }
  if (suggestions.length === 0 && evidence.henZonesWithoutVentilation > 0) {
    suggestions.push(`Ventilation missing in ${evidence.henZonesWithoutVentilation} hen zone(s); add fan or open side vents`)
  }
  if (suggestions.length === 0 && evidence.henZonesWithoutLights > 0) {
    suggestions.push(`Lighting missing in ${evidence.henZonesWithoutLights} hen zone(s); add shed lights in dark sections`)
  }
  if (suggestions.length === 0 && evidence.henZonesWithoutFeeders > 0) {
    suggestions.push(`Feeder/drinker missing in ${evidence.henZonesWithoutFeeders} hen zone(s); add enough feeding points`)
  }
  if (suggestions.length === 0 && evidence.poultryConfirmed) {
    suggestions.push(`No major setup gap detected across ${results.length} scanned image(s); continue routine checks`)
  }

  return Array.from(new Set(suggestions)).slice(0, 8)
}

function buildFarmerActions(
  score: MetricScore,
  smartAlerts: string[],
  baseSuggestions: string[],
  evidence: FarmEvidence,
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

  const usedIntents = new Set(output.map((item) => extractActionIntent(item.text)))
  const addIfIntentMissing = (intent: string, action: FarmerAction) => {
    if (usedIntents.has(intent)) return
    output.push(action)
    usedIntents.add(intent)
  }

  // Add metric-driven actions only when the corresponding image evidence supports a risk.
  if ((score.cleanliness < 75 || evidence.totalWaste > 0) && evidence.zonesWithWaste > 0) {
    addIfIntentMissing('cleaning', {
      priority: 'Today',
      text: `Clean and dry litter in ${evidence.zonesWithWaste} affected zone(s) to improve cleanliness score.`,
    })
  }
  if ((score.ventilation < 75 || evidence.henZonesWithoutVentilation > 0) && evidence.totalHens > 0) {
    addIfIntentMissing('ventilation', {
      priority: 'Today',
      text: `Ventilation is weak in ${evidence.henZonesWithoutVentilation || 1} hen zone(s); add airflow support.`,
    })
  }
  if ((score.lighting < 75 || evidence.henZonesWithoutLights > 0) && evidence.totalHens > 0) {
    addIfIntentMissing('lighting', {
      priority: 'This Week',
      text: `Lighting coverage is low in ${evidence.henZonesWithoutLights || 1} hen zone(s); add shed lights.`,
    })
  }
  if (score.density < 70 && evidence.totalHens > 0) {
    addIfIntentMissing('density', {
      priority: 'Today',
      text: `Bird density looks high for current setup; rebalance birds and feeding points.`,
    })
  }
  if (score.spaceUsage < 70 && evidence.totalHens > 0) {
    addIfIntentMissing('feed_water', {
      priority: 'This Week',
      text: `Space usage is uneven; rearrange feeder/drinker layout for smoother bird movement.`,
    })
  }
  if (evidence.henZonesWithoutFeeders > 0) {
    addIfIntentMissing('feed_water', {
      priority: 'Today',
      text: `Add feeders/drinkers in ${evidence.henZonesWithoutFeeders} hen zone(s) to reduce competition.`,
    })
  }

  if (output.length > 0 && score.overall < 95) {
    output.push({ priority: 'This Week', text: 'Re-scan after fixes to verify score improvement.' })
  }

  if (output.length === 0) {
    output.push({ priority: 'Today', text: 'No major risk detected in uploaded farm photos.' })
  }

  const seen = new Set<string>()
  return output.filter((item) => {
    const key = normalizeForCompare(item.text)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 7)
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

function isGenericActionText(text: string): boolean {
  const t = text.toLowerCase()
  return (
    t.includes('re-scan after fixes') ||
    t.includes('no major risk detected')
  )
}

const DYNAMIC_TRANSLATIONS: Record<Exclude<ModuleLang, 'en'>, Record<string, string>> = {
  hi: {
    '[Front View]': '[फ्रंट व्यू]',
    '[Left Side]': '[लेफ्ट साइड]',
    '[Right Side]': '[राइट साइड]',
    '[Top or Wide View]': '[टॉप/वाइड व्यू]',
    '[Back View]': '[बैक व्यू]',
    '[Front]': '[फ्रंट]',
    '[Left]': '[लेफ्ट]',
    '[Right]': '[राइट]',
    '[Top]': '[टॉप]',
    '[Back]': '[बैक]',
    '[Overall]': '[कुल]',
    'Immediate': 'तुरंत',
    'Today': 'आज',
    'This Week': 'इस सप्ताह',
    'THIS WEEK': 'इस सप्ताह',
    'Farm photo': 'फार्म फोटो',
    'Retake this photo': 'यह फोटो फिर लें',
    'Simple action checklist for the farmer team.': 'किसान टीम के लिए सरल कार्य सूची।',
    'Score updates after each valid scan.': 'हर सही स्कैन के बाद स्कोर अपडेट होगा।',
    'Weather and risk alerts for quick response.': 'तेज़ कार्रवाई के लिए मौसम और जोखिम अलर्ट।',
    'Extra guidance to improve farm performance.': 'फार्म प्रदर्शन सुधारने के लिए अतिरिक्त मार्गदर्शन।',
    'Waiting for live suggestions': 'लाइव सुझावों का इंतजार',
    'Scan completed. If Gemini is reachable, image-based actions will appear here.':
      'स्कैन पूरा हुआ। Gemini उपलब्ध होने पर फोटो-आधारित सुझाव यहां दिखेंगे।',
    'Weather': 'मौसम',
    'Humidity': 'आर्द्रता',
    'Wind': 'हवा',
    'Why': 'क्यों',
    'Remove': 'हटाएं',
    'Checking photos and preparing farm guidance...': 'फोटो जांचे जा रहे हैं, फार्म मार्गदर्शन तैयार हो रहा है...',
    'Pending': 'प्रतीक्षारत',
    'Upload clear farm photos to generate health score.': 'हेल्थ स्कोर बनाने के लिए स्पष्ट फार्म फोटो अपलोड करें।',
    'Weather risk is currently moderate. Continue routine biosecurity monitoring.':
      'मौसम जोखिम अभी मध्यम है। नियमित बायोसिक्योरिटी निगरानी जारी रखें।',
    'Verify waterer cleanliness and water level.': 'पानी की सफाई और जल स्तर की जांच करें।',
    'Ensure adequate space around feeders for all birds.': 'सभी पक्षियों के लिए फीडर के आसपास पर्याप्त जगह रखें।',
    'Inspect coop roofing for potential leaks.': 'शेड की छत में संभावित लीकेज की जांच करें।',
  },
  mr: {
    '[Front View]': '[फ्रंट व्ह्यू]',
    '[Left Side]': '[डावा भाग]',
    '[Right Side]': '[उजवा भाग]',
    '[Top or Wide View]': '[टॉप/वाइड व्ह्यू]',
    '[Back View]': '[मागील भाग]',
    '[Front]': '[फ्रंट]',
    '[Left]': '[डावा]',
    '[Right]': '[उजवा]',
    '[Top]': '[टॉप]',
    '[Back]': '[मागील]',
    '[Overall]': '[एकूण]',
    'Immediate': 'तात्काळ',
    'Today': 'आज',
    'This Week': 'या आठवड्यात',
    'THIS WEEK': 'या आठवड्यात',
    'Farm photo': 'फार्म फोटो',
    'Retake this photo': 'हा फोटो पुन्हा घ्या',
    'Simple action checklist for the farmer team.': 'शेतकरी टीमसाठी सोपी कृती यादी.',
    'Score updates after each valid scan.': 'प्रत्येक वैध स्कॅननंतर स्कोर अपडेट होईल.',
    'Weather and risk alerts for quick response.': 'जलद प्रतिसादासाठी हवामान आणि जोखीम सूचना.',
    'Extra guidance to improve farm performance.': 'फार्म कामगिरी सुधारण्यासाठी अतिरिक्त मार्गदर्शन.',
    'Waiting for live suggestions': 'लाइव्ह सूचना प्रतीक्षेत',
    'Scan completed. If Gemini is reachable, image-based actions will appear here.':
      'स्कॅन पूर्ण. Gemini उपलब्ध असल्यास फोटो-आधारित सूचना येथे दिसतील.',
    'Weather': 'हवामान',
    'Humidity': 'आर्द्रता',
    'Wind': 'वारा',
    'Why': 'का',
    'Remove': 'काढा',
    'Checking photos and preparing farm guidance...': 'फोटो तपासले जात आहेत, फार्म मार्गदर्शन तयार होत आहे...',
    'Pending': 'प्रलंबित',
    'Upload clear farm photos to generate health score.': 'हेल्थ स्कोर तयार करण्यासाठी स्पष्ट फार्म फोटो अपलोड करा.',
    'Weather risk is currently moderate. Continue routine biosecurity monitoring.':
      'हवामान जोखीम सध्या मध्यम आहे. नियमित जैवसुरक्षा निरीक्षण सुरू ठेवा.',
    'Verify waterer cleanliness and water level.': 'पाणीपात्राची स्वच्छता आणि पाण्याची पातळी तपासा.',
    'Ensure adequate space around feeders for all birds.': 'सर्व पक्ष्यांसाठी फीडरभोवती पुरेशी जागा ठेवा.',
    'Inspect coop roofing for potential leaks.': 'शेडच्या छपरात गळती आहे का ते तपासा.',
  },
  ur: {
    '[Front View]': '[فرنٹ ویو]',
    '[Left Side]': '[بائیں حصہ]',
    '[Right Side]': '[دائیں حصہ]',
    '[Top or Wide View]': '[اوپر/وائیڈ ویو]',
    '[Back View]': '[پیچھے کا حصہ]',
    '[Front]': '[فرنٹ]',
    '[Left]': '[بائیں]',
    '[Right]': '[دائیں]',
    '[Top]': '[اوپر]',
    '[Back]': '[پیچھے]',
    '[Overall]': '[مجموعی]',
    'Immediate': 'فوری',
    'Today': 'آج',
    'This Week': 'اس ہفتے',
    'THIS WEEK': 'اس ہفتے',
    'Farm photo': 'فارم تصویر',
    'Retake this photo': 'یہ تصویر دوبارہ لیں',
    'Simple action checklist for the farmer team.': 'فارمر ٹیم کے لیے سادہ ایکشن چیک لسٹ۔',
    'Score updates after each valid scan.': 'ہر درست اسکین کے بعد اسکور اپڈیٹ ہوگا۔',
    'Weather and risk alerts for quick response.': 'فوری ردِعمل کے لیے موسم اور خطرے کے الرٹس۔',
    'Extra guidance to improve farm performance.': 'فارم کارکردگی بہتر کرنے کے لیے اضافی رہنمائی۔',
    'Waiting for live suggestions': 'لائیو مشوروں کا انتظار',
    'Scan completed. If Gemini is reachable, image-based actions will appear here.':
      'اسکین مکمل۔ اگر Gemini دستیاب ہو تو تصویری مشورے یہاں آئیں گے۔',
    'Weather': 'موسم',
    'Humidity': 'نمی',
    'Wind': 'ہوا',
    'Why': 'کیوں',
    'Remove': 'ہٹائیں',
    'Checking photos and preparing farm guidance...': 'تصاویر چیک ہو رہی ہیں، فارم رہنمائی تیار ہو رہی ہے...',
    'Pending': 'زیرِانتظار',
    'Upload clear farm photos to generate health score.': 'ہیلتھ اسکور کے لیے واضح فارم تصاویر اپ لوڈ کریں۔',
    'Weather risk is currently moderate. Continue routine biosecurity monitoring.':
      'موسمی خطرہ اس وقت معتدل ہے۔ معمول کی بایو سکیورٹی نگرانی جاری رکھیں۔',
    'Verify waterer cleanliness and water level.': 'پانی کے برتن کی صفائی اور پانی کی سطح چیک کریں۔',
    'Ensure adequate space around feeders for all birds.': 'تمام پرندوں کے لیے فیڈرز کے اردگرد کافی جگہ رکھیں۔',
    'Inspect coop roofing for potential leaks.': 'کوپ کی چھت میں ممکنہ رِساؤ کی جانچ کریں۔',
  },
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Kept for internal scoring/iteration utilities while current UI renders Gemini-first actions.
void buildActionSuggestions
void buildFarmerActions
void isGenericActionText

function hasHenDetection(image: YoloImageResult): boolean {
  const strongHen = image.detections.filter(
    (d) =>
      matchesAlias(d.className, CLASS_ALIASES.hen) &&
      d.confidence >= 0.18 &&
      d.source !== 'fallback-coco',
  ).length

  const nonFallbackHen = image.detections.filter(
    (d) =>
      matchesAlias(d.className, CLASS_ALIASES.hen) &&
      d.confidence >= 0.12 &&
      d.source !== 'fallback-coco',
  ).length

  return strongHen >= 1 || nonFallbackHen >= 2
}

function isFarmImage(image: YoloImageResult): boolean {
  if (image.detections.length === 0) return false

  const farmObjectCount = image.detections.filter(
    (d) => d.confidence >= 0.1 && matchesAlias(d.className, FARM_CONTEXT_KEYWORDS),
  ).length

  return farmObjectCount > 0
}

function formatImageNumberList(numbers: number[]): string {
  if (numbers.length === 0) return ''
  if (numbers.length === 1) return `${numbers[0]}`
  if (numbers.length === 2) return `${numbers[0]} and ${numbers[1]}`
  return `${numbers.slice(0, -1).join(', ')} and ${numbers[numbers.length - 1]}`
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
  const cleanText = (value: string) =>
    value
      .replace(/^\{+|\}+$/g, '')
      .replace(/^"+|"+$/g, '')
      .replace(/^action:\s*/i, '')
      .replace(/^why:\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim()

  const simplifyText = (value: string) => {
    const cleaned = cleanText(value)
    if (!cleaned) return ''
    const words = cleaned.split(' ')
    return words.length > 16 ? `${words.slice(0, 16).join(' ')}...` : cleaned
  }

  const finalAction = simplifyText(actionText || whyText)
  const finalReason = simplifyText(whyText)
  const suggestionText = finalAction

  if (!suggestionText) return null
  return {
    priority,
    zone,
    suggestion: suggestionText,
    reason: finalReason && finalReason !== suggestionText ? finalReason : undefined,
  }
}

export function MultiAngleAnalysis() {
  const { user } = useAuth()
  const userHistoryKey = useMemo(() => `${HISTORY_KEY}_${user?.uid ?? 'guest'}`, [user?.uid])
  const userLangKey = useMemo(() => `${MODULE_LANG_KEY}_${user?.uid ?? 'guest'}`, [user?.uid])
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
  const [insightError, setInsightError] = useState<string | null>(null)
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>([])
  const [nonFarmPopupOpen, setNonFarmPopupOpen] = useState(false)
  const [moduleLang, setModuleLang] = useState<ModuleLang>('en')
  const conf = 0.05
  const iou = 0.45

  const t = (key: keyof (typeof MODULE_TEXT)['en']) => MODULE_TEXT[moduleLang][key] ?? MODULE_TEXT.en[key]
  const localizeDynamicText = (value: string): string => {
    if (moduleLang === 'en') return value
    const dict = DYNAMIC_TRANSLATIONS[moduleLang]
    let output = value
    for (const [enText, translated] of Object.entries(dict)) {
      output = output.replace(new RegExp(escapeRegExp(enText), 'gi'), translated)
    }
    // Normalize common zone/priority labels generated by AI text.
    const zoneMap: Record<Exclude<ModuleLang, 'en'>, Record<string, string>> = {
      hi: { Front: 'फ्रंट', Left: 'लेफ्ट', Right: 'राइट', Top: 'टॉप', Back: 'बैक', Overall: 'कुल' },
      mr: { Front: 'फ्रंट', Left: 'डावा', Right: 'उजवा', Top: 'टॉप', Back: 'मागील', Overall: 'एकूण' },
      ur: { Front: 'فرنٹ', Left: 'بائیں', Right: 'دائیں', Top: 'اوپر', Back: 'پیچھے', Overall: 'مجموعی' },
    }
    const priorityMap: Record<Exclude<ModuleLang, 'en'>, Record<string, string>> = {
      hi: { Immediate: 'तुरंत', Today: 'आज', 'This Week': 'इस सप्ताह' },
      mr: { Immediate: 'तात्काळ', Today: 'आज', 'This Week': 'या आठवड्यात' },
      ur: { Immediate: 'فوری', Today: 'آج', 'This Week': 'اس ہفتے' },
    }
    for (const [enZone, localZone] of Object.entries(zoneMap[moduleLang])) {
      output = output.replace(new RegExp(`\\[${escapeRegExp(enZone)}\\]`, 'gi'), `[${localZone}]`)
      output = output.replace(new RegExp(`\\b${escapeRegExp(enZone)}\\b`, 'gi'), localZone)
    }
    for (const [enPriority, localPriority] of Object.entries(priorityMap[moduleLang])) {
      output = output.replace(new RegExp(`\\b${escapeRegExp(enPriority)}\\b`, 'gi'), localPriority)
    }
    return output
  }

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
  }, [userHistoryKey])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(userHistoryKey)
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
      localStorage.setItem(userHistoryKey, JSON.stringify(scanHistory.slice(0, 10)))
    } catch {
      // Ignore storage failures.
    }
  }, [scanHistory, userHistoryKey])

  useEffect(() => {
    try {
      const saved = localStorage.getItem(userLangKey)
      if (saved === 'en' || saved === 'hi' || saved === 'mr' || saved === 'ur') {
        setModuleLang(saved)
      }
    } catch {
      setModuleLang('en')
    }
  }, [userLangKey])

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

  const farmLabeledResults = useMemo(
    () => labeledResults.filter((image) => isFarmImage(image)),
    [labeledResults],
  )
  const findings = useMemo(() => buildFindings(farmLabeledResults), [farmLabeledResults])
  const evidence = useMemo(() => collectFarmEvidence(farmLabeledResults), [farmLabeledResults])
  void evidence
  const score = useMemo(() => computeScores(farmLabeledResults, findings), [farmLabeledResults, findings])
  const smartAlerts = useMemo(() => buildSmartAlerts(findings, score), [findings, score])
  const activeAlerts = weatherAlerts.length > 0 ? weatherAlerts : smartAlerts
  const displayAlerts = useMemo(() => Array.from(new Set(activeAlerts)), [activeAlerts])
  const geminiSuggestionViews = useMemo(
    () => {
      const parsed = geminiSuggestions
        .map((item) => parseGeminiSuggestionView(item))
        .filter((item): item is GeminiSuggestionView => item !== null)

      const seen = new Set<string>()
      return parsed
        .filter((item) => {
          const key = normalizeForCompare(`${item.priority}-${item.zone}-${item.suggestion}-${item.reason ?? ''}`)
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
        .slice(0, 7)
    },
    [geminiSuggestions],
  )
  const whatToDoActions = useMemo(() => {
    const actionable = geminiSuggestionViews.filter((item) => item.priority !== 'This Week')
    const source = actionable.length > 0 ? actionable : geminiSuggestionViews.slice(0, 4)
    return source.slice(0, 5).map((item) => ({
      priority: item.priority,
      text: item.zone === 'Overall' ? item.suggestion : `${item.zone}: ${item.suggestion}`,
    }))
  }, [geminiSuggestionViews])

  const suggestionCards = useMemo(() => {
    const supportive = geminiSuggestionViews.filter((item) => item.priority === 'This Week')
    const source = supportive.length > 0 ? supportive : geminiSuggestionViews.slice(0, 5)
    return source.slice(0, 5)
  }, [geminiSuggestionViews])
  const perImageFarmStatus = useMemo(() => {
    const map = new Map<number, boolean>()
    labeledResults.forEach((image, index) => {
      map.set(index + 1, isFarmImage(image))
    })
    return map
  }, [labeledResults])
  const anyHenDetected = useMemo(
    () => labeledResults.some((image) => hasHenDetection(image)),
    [labeledResults],
  )
  const poultryConfirmed =
    anyHenDetected || farmLabeledResults.length > 0
  const scoreReady = poultryConfirmed
  const scoreCondition = !scoreReady
    ? localizeDynamicText('Pending')
    : score.overall >= 80
      ? 'Good'
      : score.overall >= 55
        ? 'Moderate'
        : 'Poor'
  const scoreColor = !scoreReady ? '#94A3B8' : score.overall >= 80 ? '#16A34A' : score.overall >= 55 ? '#F59E0B' : '#DC2626'
  const ringRadius = 58
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringProgress = scoreReady ? score.overall : 18
  const ringOffset = ringCircumference - (ringProgress / 100) * ringCircumference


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
      const message = `Camera is not supported in this browser. Use ${t('selectDevice')}.`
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
      const derivedFarmLabeled = derivedLabeled.filter((image) => isFarmImage(image))
      const derivedFindings = buildFindings(derivedFarmLabeled)
      const derivedScore = computeScores(derivedFarmLabeled, derivedFindings)
      const derivedNonFarmNumbers = derivedLabeled
        .map((image, index) => ({ index, image }))
        .filter((item) => !isFarmImage(item.image))
        .map((item) => item.index + 1)
      const derivedAnyHenDetected = derivedLabeled.some((image) => hasHenDetection(image))
      const poultryDetected =
        derivedAnyHenDetected || derivedFarmLabeled.length > 0

      pushScanHistory({
        location,
        imageCount: preparedInputs.length,
        poultryDetected,
        overallScore: derivedScore.overall,
      })

      if (derivedNonFarmNumbers.length > 0 && poultryDetected) {
        const label = derivedNonFarmNumbers.length === 1 ? 'Image' : 'Images'
        const verb = derivedNonFarmNumbers.length === 1 ? 'is' : 'are'
        const list = formatImageNumberList(derivedNonFarmNumbers)
        setScanError(`${label} ${list} ${verb} not clear poultry farm photos. Please retake ${derivedNonFarmNumbers.length === 1 ? 'this image' : 'these images'}.`)
      } else {
        setScanError(null)
      }

      if (!poultryDetected) {
        setWeatherAlerts(['Poultry farm not confirmed from uploaded images. Please upload proper poultry farm photos.'])
        setWeatherSnapshot(null)
        setGeminiSuggestions([])
        // Show blocking popup only when model finds nothing at all.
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
          language: moduleLang,
          },
          preparedInputs.map((item) => item.file),
        )
        const useGeminiOutput = gemini.source === 'gemini'
        setGeminiSuggestions(useGeminiOutput ? gemini.suggestions : [])
        setGeminiSource(gemini.source ?? null)
        if (!useGeminiOutput) {
          setInsightError(`Gemini unavailable: ${gemini.error ?? 'No live Gemini response received.'}`)
        }
      } catch (error) {
        setInsightError(error instanceof Error ? error.message : 'Gemini suggestion request failed.')
        setGeminiSuggestions([])
        setGeminiSource(null)
      }
    } catch (error) {
      setScanError(error instanceof Error ? error.message : 'Failed to run YOLOv8 scan.')
      setScanData(null)
    } finally {
      setIsScanning(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto min-h-screen px-2.5 sm:px-6 lg:px-8 py-4 sm:py-8 bg-[#16181c] sm:bg-[#F8F5F0]">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[20px] border border-white/10 sm:border-transparent bg-[#1f2329] sm:bg-gradient-to-r sm:from-[#14532D] sm:to-[#16A34A] text-white p-4 sm:p-6 shadow-[0_12px_30px_rgba(0,0,0,0.35)] sm:shadow-[0_12px_30px_rgba(20,83,45,0.22)]"
      >
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-white/85">PashuMitra</p>
            <h1 className="mt-2 text-[1.35rem] leading-tight sm:text-2xl md:text-3xl font-bold">{t('pageTitle')}</h1>
            <p className="mt-2 text-sm text-white/90">{t('pageSubtitle')}</p>
          </div>
          <div className="w-full sm:w-auto sm:min-w-[180px]">
            <label className="block text-xs font-semibold text-white/90 mb-1">{t('langLabel')}</label>
            <select
              value={moduleLang}
              onChange={(e) => {
                const next = e.target.value as ModuleLang
                setModuleLang(next)
                localStorage.setItem(userLangKey, next)
              }}
              className="w-full rounded-xl border border-white/30 bg-white/15 px-3 py-2 text-sm text-white backdrop-blur placeholder-white/70 focus:outline-none"
            >
              <option value="en" className="text-black">English</option>
              <option value="hi" className="text-black">हिन्दी</option>
              <option value="mr" className="text-black">मराठी</option>
              <option value="ur" className="text-black">اردو</option>
            </select>
          </div>
        </div>
      </motion.div>

      <section className="mt-5 sm:mt-6 rounded-[20px] border border-white/10 sm:border-transparent bg-[#20242a] sm:bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('uploadTitle')}</h2>
            <p className="text-sm text-white/70 sm:text-[#14532D]/70 mt-1">{t('uploadSubtitle')}</p>
            <p className="text-xs text-white/55 sm:text-[#14532D]/55 mt-1">Add clear shed photos so scan quality stays high.</p>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end sm:gap-3 max-sm:sticky max-sm:bottom-2 max-sm:z-20 max-sm:rounded-2xl max-sm:border max-sm:border-white/10 max-sm:bg-[#16181c]/90 max-sm:p-2 max-sm:backdrop-blur">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#166534] border border-[#86EFAC]">
              {uploadedCount}/{MAX_IMAGES}
            </span>
            <button
              type="button"
              onClick={openPicker}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors"
            >
              {t('upload')}
            </button>
            <button
              type="button"
              onClick={handleScan}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#0f3f23] transition-colors"
            >
              {isScanning ? t('scanning') : t('scanFarm')}
            </button>
            <button
              type="button"
              onClick={clearAllFields}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border border-[#DC2626]/30 text-[#B91C1C] text-sm font-semibold hover:bg-[#FEF2F2] transition-colors"
            >
              {t('clear')}
            </button>
            {uploadedCount >= MAX_IMAGES && (
              <button
                type="button"
                onClick={retakeAllPhotos}
                className="w-full sm:w-auto px-4 py-2 rounded-xl border border-[#14532D]/30 text-[#E7FBEF] sm:text-[#14532D] text-sm font-semibold hover:bg-[#F8F5F0] transition-colors"
              >
                {t('retake')}
              </button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#D1FADF] sm:text-[#14532D]">
            <span>{t('progress')}</span>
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
              <h3 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('addPhotos')}</h3>
              <p className="mt-1 text-sm text-white/70 sm:text-[#14532D]/70">
                {t('chooseSource')}
              </p>
              <p className="mt-1 text-xs text-[#E7FBEF] sm:text-[#14532D]/60">
                {t('tipCamera')}
              </p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={openCamera}
                  className="rounded-xl border border-[#16A34A]/30 bg-[#ECFDF3] px-4 py-3 text-sm font-semibold text-[#E7FBEF] sm:text-[#14532D] hover:bg-[#D9FBE8]"
                >
                  📷 {t('openCamera')}
                </button>
                <button
                  type="button"
                  onClick={openDevicePicker}
                  className="rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#15803D]"
                >
                  🖼️ {t('selectDevice')}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="mt-3 w-full rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm text-[#E7FBEF] sm:text-[#14532D] hover:bg-[#F8F5F0]"
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        )}

        {cameraOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-3xl rounded-[20px] bg-white border border-[#E5DED5] shadow-[0_20px_40px_rgba(15,23,42,0.24)] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('cameraCapture')}</h3>
                  <p className="text-sm text-white/70 sm:text-[#14532D]/70">
                    {t('captureHint')}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF3] text-[#166534] border border-[#86EFAC]">
                  {t('captured')} {cameraShots.length}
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
                  {t('capture')}
                </button>
                <button
                  type="button"
                  onClick={useCameraPhotos}
                  className="rounded-xl bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f3f23]"
                >
                  {t('usePhotos')}
                </button>
                <button
                  type="button"
                  onClick={() => closeCamera()}
                  className="rounded-xl border border-[#14532D]/20 px-4 py-2 text-sm text-[#E7FBEF] sm:text-[#14532D] hover:bg-[#F8F5F0]"
                >
                  {t('cancel')}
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
                        {localizeDynamicText('Remove')}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 rounded-2xl border border-white/10 sm:border-[#D6CCC2] p-4 bg-[#171a1f] sm:bg-[#FCFAF6]">
          <label className="text-sm font-medium text-[#E7FBEF] sm:text-[#14532D]">{t('location')}</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="mt-2 w-full rounded-xl border border-white/15 sm:border-[#D6CCC2] bg-[#0f1115] sm:bg-white px-3 py-2 text-sm text-white sm:text-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30"
            placeholder="e.g. Pune, Maharashtra"
          />
        </div>

        <div className="mt-5 sm:grid sm:grid-cols-2 lg:grid-cols-5 sm:gap-3 flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory">
          {images.map((image, index) => (
            <div key={image.id} className="group min-w-[240px] sm:min-w-0 rounded-[16px] border border-white/10 sm:border-[#E5DED5] bg-[#111317] sm:bg-white overflow-hidden shadow-sm snap-start">
              <div className="aspect-[4/3] bg-[#2a2f36] sm:bg-[#F4EEE5] overflow-hidden">
                <img src={image.previewUrl} alt={image.file.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
              </div>
              <div className="p-3">
                <p className="text-xs font-semibold text-[#E7FBEF] sm:text-[#14532D]">📍 {angleInputs[index]?.label ?? `Photo ${index + 1}`}</p>
                <p className="text-xs text-white/65 sm:text-[#14532D]/70 truncate mt-1">{image.file.name}</p>
                {scanData && (
                  <p
                    className={`mt-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      perImageFarmStatus.get(index + 1)
                        ? 'border-[#86EFAC] bg-[#ECFDF3] text-[#166534]'
                        : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    {localizeDynamicText(perImageFarmStatus.get(index + 1) ? 'Farm photo ✅' : 'Retake this photo ⚠️')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(image.id)}
                  className="mt-2 text-xs text-[#DC2626] hover:underline"
                >
                  {t('clear')}
                </button>
              </div>
            </div>
          ))}
          {Array.from({ length: Math.max(0, MAX_IMAGES - images.length) }).map((_, idx) => (
            <div key={`empty-${idx}`} className="min-w-[240px] sm:min-w-0 rounded-[16px] border-2 border-dashed border-white/20 sm:border-[#D6CCC2] bg-[#171a1f] sm:bg-[#FCFAF6] p-4 text-center text-sm text-white/60 sm:text-[#14532D]/60 snap-start">{t('empty')}</div>
          ))}
        </div>

        {scanError && (
          <p className="mt-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] text-sm px-3 py-2">{localizeDynamicText(scanError)}</p>
        )}
      </section>

      <section className="mt-5 sm:mt-6 rounded-[20px] border border-white/10 sm:border-transparent bg-[#20242a] sm:bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
        {isScanning && (
          <div className="mb-4 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3] p-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg">🔍</span>
              <div>
                <p className="font-semibold text-[#166534]">{t('scanning')}</p>
                <p className="text-sm text-[#166534]/80">{t('pageSubtitle')}</p>
              </div>
            </div>
            <div className="mt-3 h-2 rounded-full bg-[#D1FAE5] overflow-hidden">
              <div className="h-full w-1/3 rounded-full bg-[#16A34A] animate-[pulse_1.2s_ease-in-out_infinite]" />
            </div>
          </div>
        )}
        <h2 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('scanStatus')}</h2>
        {!scanData ? (
          <p className="mt-3 text-sm text-white/70 sm:text-[#14532D]/70">{t('uploadAndScan')}</p>
        ) : poultryConfirmed ? (
          <div className="mt-3 rounded-2xl border border-[#86EFAC] bg-[#ECFDF3] px-4 py-3 text-[#166534] text-sm">
            <p className="font-semibold">{t('farmScanDone')}</p>
            <p className="mt-1">{t('farmScanDoneSub')}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-white/70 sm:text-[#14532D]/70">{t('waitingValid')}</p>
        )}
      </section>

      <section className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        <div className="lg:col-span-2 rounded-[20px] border border-white/10 sm:border-transparent bg-[#20242a] sm:bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
          <h2 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('whatToDo')}</h2>
          <p className="mt-1 text-xs text-white/60 sm:text-[#14532D]/60">{localizeDynamicText('Simple action checklist for the farmer team.')}</p>
          {!scanData ? (
            <p className="mt-4 text-sm text-white/70 sm:text-[#14532D]/70">{t('runScanChecklist')}</p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="space-y-3">
                <div className="rounded-[16px] border border-[#E5DED5] p-4 bg-white">
                  {!scanData ? (
                    <p className="text-sm text-white/70 sm:text-[#14532D]/70">{t('runScanChecklist')}</p>
                  ) : whatToDoActions.length === 0 ? (
                    <div className="rounded-xl bg-[#ECFDF3] border border-[#86EFAC] px-3 py-3">
                      <p className="text-sm font-semibold text-[#166534]">✅ {localizeDynamicText('Waiting for live suggestions')}</p>
                      <p className="mt-1 text-sm text-[#166534]/90">
                        {localizeDynamicText('Scan completed. If Gemini is reachable, image-based actions will appear here.')}
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2 text-sm text-[#E7FBEF] sm:text-[#14532D]/90 max-h-[46vh] overflow-y-auto pr-1">
                      {whatToDoActions.map((item, index) => (
                        <li key={`${item.priority}-${index}`} className="rounded-xl bg-[#FCFAF6] border border-[#E5DED5] px-3 py-2">
                          <span className="mr-2">
                            {item.priority === 'Immediate' ? '❌' : item.priority === 'Today' ? '⚠️' : '✔️'}
                          </span>
                          {localizeDynamicText(item.text)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[20px] border border-white/10 sm:border-transparent bg-[#20242a] sm:bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
          <h2 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('healthScore')}</h2>
          <p className="mt-1 text-xs text-white/60 sm:text-[#14532D]/60">{localizeDynamicText('Score updates after each valid scan.')}</p>
          <div className="mt-4 flex justify-center">
            <div className="relative h-40 w-40 sm:h-44 sm:w-44 rounded-full border border-[#E5DED5] bg-[#FCFAF6] p-2">
              <svg viewBox="0 0 140 140" className="h-36 w-36 sm:h-40 sm:w-40 -rotate-90">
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
                <p className="text-2xl sm:text-3xl font-bold text-[#E7FBEF] sm:text-[#14532D]">{scoreReady ? `${score.overall}/100` : '--/100'}</p>
                <p className="text-xs font-semibold" style={{ color: scoreColor }}>
                  {t('farmCondition')}: {scoreCondition}
                </p>
              </div>
            </div>
          </div>
          {!scoreReady ? (
            <div className="mt-4 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3 py-3">
              <p className="text-sm font-semibold text-[#92400E]">{localizeDynamicText('Upload clear farm photos to generate health score.')}</p>
              <p className="mt-1 text-xs text-[#92400E]/80">{t('scorePending')}</p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 text-sm text-white/85 sm:text-[#14532D]/85">
              <p>{t('cleanliness')}: <strong>{score.cleanliness}</strong></p>
              <p>{t('density')}: <strong>{score.density}</strong></p>
              <p>{t('ventilation')}: <strong>{score.ventilation}</strong></p>
              <p>{t('lighting')}: <strong>{score.lighting}</strong></p>
              <p className="col-span-2">{t('spaceUsage')}: <strong>{score.spaceUsage}</strong></p>
            </div>
          )}
        </div>
      </section>

      <section className="mt-5 sm:mt-6 rounded-[20px] border border-white/10 sm:border-transparent bg-[#20242a] sm:bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:shadow-[0_8px_24px_rgba(20,23,28,0.08)]">
        <h2 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('notifications')}</h2>
        <p className="mt-1 text-xs text-white/60 sm:text-[#14532D]/60">{localizeDynamicText('Weather and risk alerts for quick response.')}</p>
        {!scanData ? (
          <p className="mt-3 text-sm text-white/70 sm:text-[#14532D]/70">{t('runScanAlerts')}</p>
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
                  <p>{danger ? '🔴' : '🟠'} {localizeDynamicText(alert)}</p>
                </div>
              )
            })}
          </div>
        )}
        {weatherSnapshot && (
          <div className="mt-3 rounded-xl border border-[#E5DED5] bg-[#FCFAF6] px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#E7FBEF] sm:text-[#14532D]/60">
              {localizeDynamicText('Weather')} Snapshot
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-full bg-white border border-[#D6CCC2] px-2.5 py-1 text-xs text-[#E7FBEF] sm:text-[#14532D]">
                🌡️ {weatherSnapshot.temperatureC.toFixed(1)}°C
              </span>
              <span className="inline-flex items-center rounded-full bg-white border border-[#D6CCC2] px-2.5 py-1 text-xs text-[#E7FBEF] sm:text-[#14532D]">
                💧 {localizeDynamicText('Humidity')}: {weatherSnapshot.humidity.toFixed(0)}%
              </span>
              <span className="inline-flex items-center rounded-full bg-white border border-[#D6CCC2] px-2.5 py-1 text-xs text-[#E7FBEF] sm:text-[#14532D]">
                🌬️ {localizeDynamicText('Wind')}: {weatherSnapshot.windKph.toFixed(1)} km/h
              </span>
            </div>
          </div>
        )}
      </section>

      <section className="mt-5 sm:mt-6 rounded-[20px] border border-white/10 sm:border-transparent bg-[#20242a] sm:bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:shadow-[0_8px_24px_rgba(20,23,28,0.08)] mb-5 sm:mb-6">
        <h2 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('aiSuggestions')}</h2>
        <p className="mt-1 text-xs text-white/60 sm:text-[#14532D]/60">{localizeDynamicText('Extra guidance to improve farm performance.')}</p>
        {geminiSource === 'fallback' ? <p className="mt-2 text-xs text-[#B45309]">{t('usingFallback')}</p> : null}
        {!scanData ? (
          <p className="mt-3 text-sm text-white/70 sm:text-[#14532D]/70">{t('scanForAi')}</p>
        ) : suggestionCards.length === 0 ? (
          <div className="mt-3 rounded-xl bg-[#ECFDF3] border border-[#86EFAC] px-3 py-3">
            <p className="text-sm font-semibold text-[#166534]">💡 {t('noAiFallbackTitle')}</p>
            <p className="mt-1 text-sm text-[#166534]/90">{t('noAiFallbackBody')}</p>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestionCards.map((item, index) => {
              return (
                <div
                  key={`${index}-${item.zone}-${item.suggestion}`}
                  className="rounded-[16px] border border-[#E5DED5] bg-[#FCFAF6] px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#E7FBEF] sm:text-[#14532D]">📌 {localizeDynamicText(item.zone)}</p>
                    <span className="inline-flex items-center rounded-full border border-[#D6CCC2] bg-white px-2 py-0.5 text-[11px] font-semibold uppercase text-[#E7FBEF] sm:text-[#14532D]">
                      {localizeDynamicText(item.priority)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-white/85 sm:text-[#14532D]/85">{localizeDynamicText(item.suggestion)}</p>
                  {item.reason ? <p className="mt-1 text-xs text-[#E7FBEF] sm:text-[#14532D]/65">{localizeDynamicText('Why')}: {localizeDynamicText(item.reason)}</p> : null}
                </div>
              )
            })}
          </div>
        )}
        {insightError && (
          <p className="mt-3 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-sm px-3 py-2">
            {localizeDynamicText(insightError)}
          </p>
        )}
      </section>

      <section className="mt-5 sm:mt-6 rounded-[20px] border border-white/10 sm:border-transparent bg-[#20242a] sm:bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)] sm:shadow-[0_8px_24px_rgba(20,23,28,0.08)] mb-5 sm:mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('scanHistory')}</h2>
          {scanHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setScanHistory([])}
              className="rounded-xl border border-[#DC2626]/30 px-3 py-1 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              {t('clearHistory')}
            </button>
          )}
        </div>
        {scanHistory.length === 0 ? (
          <p className="mt-3 text-sm text-white/70 sm:text-[#14532D]/70">{t('noScans')}</p>
        ) : (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {scanHistory.map((item) => (
              <div key={item.id} className="rounded-xl border border-[#E5DED5] bg-[#FCFAF6] p-3 text-sm text-[#E7FBEF] sm:text-[#14532D]">
                <p className="font-semibold">
                  {item.poultryDetected ? t('poultryDetected') : t('notPoultryImage')}
                </p>
                <p className="text-xs text-white/70 sm:text-[#14532D]/70 mt-1">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
                <p className="mt-1">{t('location')}: {item.location}</p>
                <p>{t('photos')}: {item.imageCount} | {t('score')}: {item.overallScore}/100</p>
              </div>
            ))}
          </div>
        )}
      </section>
      {nonFarmPopupOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-[20px] border border-[#FCA5A5] bg-white p-5 shadow-[0_20px_40px_rgba(15,23,42,0.24)]">
            <h3 className="text-lg font-semibold text-[#B91C1C]">{t('popupTitle')}</h3>
            <p className="mt-2 text-sm text-[#7F1D1D]">
              {t('popupDesc')}
            </p>
            <button
              type="button"
              onClick={handleNonFarmPopupOk}
              className="mt-4 w-full rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
            >
              {t('ok')}
            </button>
          </div>
        </div>
      )}

      {isScanning && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0f172a]/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-[22px] bg-white border border-[#E5DED5] shadow-[0_24px_60px_rgba(15,23,42,0.30)] p-6">
            <div className="flex items-center gap-4">
              <div className="relative h-14 w-14">
                <div className="absolute inset-0 rounded-full border-4 border-[#16A34A]/20" />
                <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#16A34A] animate-spin" />
                <div className="absolute inset-2 rounded-full bg-[#ECFDF3] border border-[#86EFAC]" />
              </div>
              <div>
                <p className="text-base font-semibold text-[#E7FBEF] sm:text-[#14532D]">{t('scanning')}</p>
                <p className="text-sm text-[#E7FBEF] sm:text-[#14532D]/75">{localizeDynamicText('Checking photos and preparing farm guidance...')}</p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <div className="h-2 rounded-full bg-[#E8E1D8] overflow-hidden">
                <div className="h-full w-1/2 rounded-full bg-[#16A34A] animate-[pulse_1s_ease-in-out_infinite]" />
              </div>
              <div className="flex items-center gap-1.5 text-[#166534]">
                <span className="h-2 w-2 rounded-full bg-[#16A34A] animate-bounce [animation-delay:-0.2s]" />
                <span className="h-2 w-2 rounded-full bg-[#16A34A] animate-bounce [animation-delay:-0.1s]" />
                <span className="h-2 w-2 rounded-full bg-[#16A34A] animate-bounce" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}



