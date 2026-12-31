import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill'
import { onBeforeUnmount, ref, type Ref } from 'vue'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

// Le lecteur est servi par l'app, pas par un CDN : il marche sans réseau.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path),
  },
})

const SCAN_INTERVAL_MS = 200
const BARCODE = /^\d{8,14}$/

export type CameraState = 'starting' | 'live' | 'refused' | 'unavailable'

export function useBarcodeReader(
  video: Ref<HTMLVideoElement | null>,
  onFound: (barcode: string) => void,
) {
  const cameraState = ref<CameraState>('starting')
  const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
  let stream: MediaStream | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let isStopped = false

  async function read(source: HTMLVideoElement | Blob): Promise<string | null> {
    const codes = await detector.detect(source)
    return codes.map((code) => code.rawValue).find((value) => BARCODE.test(value)) ?? null
  }

  async function startCamera(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraState.value = 'unavailable'
      return
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 } },
      })
      if (isStopped || !video.value) return stopCamera()
      video.value.srcObject = stream
      await video.value.play()
      cameraState.value = 'live'
      void scan()
    } catch (error) {
      const isRefused = error instanceof DOMException && error.name === 'NotAllowedError'
      cameraState.value = isRefused ? 'refused' : 'unavailable'
      stopCamera()
    }
  }

  async function scan(): Promise<void> {
    if (isStopped || !video.value) return
    try {
      const barcode = await read(video.value)
      if (barcode && !isStopped) {
        stopCamera()
        onFound(barcode)
        return
      }
    } catch (error) {
      console.error('Lecture du code-barres impossible', error)
      cameraState.value = 'unavailable'
      stopCamera()
      return
    }
    timer = setTimeout(() => void scan(), SCAN_INTERVAL_MS)
  }

  function stopCamera(): void {
    isStopped = true
    clearTimeout(timer)
    stream?.getTracks().forEach((track) => track.stop())
    stream = null
  }
  onBeforeUnmount(stopCamera)

  return { cameraState, startCamera, stopCamera, readPhoto: (photo: Blob) => read(photo) }
}
