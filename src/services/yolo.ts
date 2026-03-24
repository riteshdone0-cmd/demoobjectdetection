export type YoloDetection = {
  className: string
  confidence: number
  bbox: [number, number, number, number]
  source?: 'primary' | 'fallback-coco'
}

export type YoloImageResult = {
  position: string
  filename: string
  width: number
  height: number
  detections: YoloDetection[]
}

export type YoloAnalyzeResponse = {
  model: string
  modelPath?: string
  fallbackModelPath?: string
  conf?: number
  iou?: number
  imageCount: number
  results: YoloImageResult[]
}

type ScanInput = {
  position: string
  file: File
}

type AnalyzeOptions = {
  conf?: number
  iou?: number
}

export async function analyzeWithYolo(
  inputs: ScanInput[],
  options: AnalyzeOptions = {},
): Promise<YoloAnalyzeResponse> {
  const formData = new FormData()

  for (const input of inputs) {
    formData.append('images', input.file)
    formData.append('positions', input.position)
  }

  formData.append('conf', String(options.conf ?? 0.2))
  formData.append('iou', String(options.iou ?? 0.45))

  const response = await fetch('/api/yolov8/analyze', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || 'YOLOv8 analysis failed')
  }

  return (await response.json()) as YoloAnalyzeResponse
}
