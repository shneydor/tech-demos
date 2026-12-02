import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { triangulate, type Vec2, type Vec3 } from '../lib/geom.ts'
import { posePrism, type PosedFace } from '../lib/pose.ts'

type Props = {
  mathPoly: Vec2[]
  depth: number
  fold: number
  photo: HTMLCanvasElement
  sideColors: string[]
}

type FoldUpdater = (faces: PosedFace[], center: Vec3) => void

function subtract(attr: THREE.BufferAttribute, corners: Vec3[], center: Vec3, indices?: number[]) {
  const arr = attr.array as Float32Array
  const count = indices ? indices.length : corners.length
  for (let i = 0; i < count; i++) {
    const p = corners[indices ? indices[i] : i]
    arr[i * 3] = p.x - center.x
    arr[i * 3 + 1] = p.y - center.y
    arr[i * 3 + 2] = p.z - center.z
  }
  attr.needsUpdate = true
}

export function PaperPreview({ mathPoly, depth, fold, photo, sideColors }: Props) {
  const mountRef = useRef<HTMLDivElement>(null)
  const latest = useRef({ mathPoly, depth, fold, photo, sideColors })
  latest.current = { mathPoly, depth, fold, photo, sideColors }
  const api = useRef<{ rebuild: () => void; applyFold: () => void } | null>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NoToneMapping
    renderer.setClearColor(0xf7f7f8, 1)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 5000)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.rotateSpeed = 0.55
    controls.zoomSpeed = 0.7
    mount.appendChild(renderer.domElement)
    let userAimed = false
    controls.addEventListener('start', () => {
      userAimed = true
    })

    const group = new THREE.Group()
    scene.add(group)
    scene.add(new THREE.AmbientLight(0xffffff, 0.78))
    const key = new THREE.DirectionalLight(0xffffff, 1.25)
    key.position.set(1.6, 2.4, 3.2)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0xc6f27a, 0.45)
    rim.position.set(-2.4, 0.4, -1.2)
    scene.add(rim)

    const disposables: Array<{ dispose: () => void }> = []
    let updaters: FoldUpdater[] = []
    let center: Vec3 = { x: 0, y: 0, z: 0 }

    const resize = () => {
      const width = mount.clientWidth || 640
      const height = mount.clientHeight || 420
      renderer.setSize(width, height, false)
      camera.aspect = width / Math.max(1, height)
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(mount)
    resize()

    const rebuild = () => {
      for (const item of disposables) item.dispose()
      disposables.length = 0
      while (group.children.length) group.remove(group.children[0])
      updaters = []

      const current = latest.current
      const poly = current.mathPoly
      if (poly.length < 3) return
      const posedFolded = posePrism(poly, current.depth, 1)
      let sx = 0
      let sy = 0
      let sz = 0
      let sn = 0
      for (const face of posedFolded) {
        for (const p of face.corners) {
          sx += p.x
          sy += p.y
          sz += p.z
          sn++
        }
      }
      center = { x: sx / sn, y: sy / sn, z: sz / sn }

      userAimed = false
      controls.target.set(0, 0, 0)
      camera.position.set(0.55, 0.42, 1)
      camera.updateProjectionMatrix()

      const texture = new THREE.CanvasTexture(current.photo)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.flipY = true
      texture.needsUpdate = true
      disposables.push(texture)

      const indices = triangulate(poly)
      const frontGeo = new THREE.BufferGeometry()
      frontGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(poly.length * 3), 3))
      const uvs = new Float32Array(poly.length * 2)
      for (let i = 0; i < poly.length; i++) {
        uvs[i * 2] = poly[i].x / current.photo.width
        uvs[i * 2 + 1] = 1 + poly[i].y / current.photo.height
      }
      frontGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
      frontGeo.setIndex(indices)
      const frontMat = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.9,
        metalness: 0,
        side: THREE.DoubleSide,
      })
      const frontMesh = new THREE.Mesh(frontGeo, frontMat)
      frontMesh.frustumCulled = false
      group.add(frontMesh)
      disposables.push(frontGeo, frontMat)

      const backGeo = new THREE.BufferGeometry()
      backGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(poly.length * 3), 3))
      backGeo.setAttribute('uv', new THREE.BufferAttribute(uvs.slice(), 2))
      backGeo.setIndex(indices.slice())
      const backMat = new THREE.MeshStandardMaterial({
        map: texture,
        color: 0x8d8d8d,
        roughness: 0.95,
        metalness: 0,
        side: THREE.DoubleSide,
      })
      const backMesh = new THREE.Mesh(backGeo, backMat)
      backMesh.frustumCulled = false
      group.add(backMesh)
      disposables.push(backGeo, backMat)

      const lineMat = new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55 })
      disposables.push(lineMat)

      const addLoop = (getCorners: (faces: PosedFace[]) => Vec3[]) => {
        const count = getCorners(posedFolded).length
        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((count + 1) * 3), 3))
        const line = new THREE.Line(geo, lineMat)
        line.frustumCulled = false
        group.add(line)
        disposables.push(geo)
        updaters.push((faces, origin) => {
          const corners = getCorners(faces)
          const attr = geo.getAttribute('position') as THREE.BufferAttribute
          subtract(attr, [...corners, corners[0]], origin)
        })
      }

      updaters.push((faces, origin) => {
        const front = faces.find((face) => face.kind === 'front')
        const back = faces.find((face) => face.kind === 'back')
        if (!front || !back) return
        const frontAttr = frontGeo.getAttribute('position') as THREE.BufferAttribute
        const backAttr = backGeo.getAttribute('position') as THREE.BufferAttribute
        subtract(frontAttr, front.corners, origin)
        subtract(backAttr, back.corners, origin)
        frontGeo.computeVertexNormals()
        backGeo.computeVertexNormals()
      })
      addLoop((faces) => faces.find((face) => face.kind === 'front')?.corners ?? [])
      addLoop((faces) => faces.find((face) => face.kind === 'back')?.corners ?? [])

      for (let i = 0; i < poly.length; i++) {
        const color = new THREE.Color(current.sideColors[i] || '#c5c8c2')
        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
        geo.setIndex([0, 1, 2, 0, 2, 3])
        const mat = new THREE.MeshStandardMaterial({
          color,
          roughness: 0.92,
          metalness: 0,
          side: THREE.DoubleSide,
        })
        const mesh = new THREE.Mesh(geo, mat)
        mesh.frustumCulled = false
        group.add(mesh)
        disposables.push(geo, mat)
        const edge = i
        updaters.push((faces, origin) => {
          const side = faces.find((face) => face.edge === edge)
          if (!side) return
          const attr = geo.getAttribute('position') as THREE.BufferAttribute
          subtract(attr, side.corners, origin)
          geo.computeVertexNormals()
        })
        addLoop((faces) => faces.find((face) => face.edge === edge)?.corners ?? [])
      }
    }

    const frameTo = (radius: number) => {
      const aspect = camera.aspect || 1
      const vertical = (camera.fov * Math.PI) / 360
      const horizontal = Math.atan(Math.tan(vertical) * Math.max(aspect, 0.35))
      const distance = (radius / Math.min(Math.sin(vertical), Math.sin(horizontal))) * 1.05
      const offset = camera.position.clone().sub(controls.target)
      if (offset.lengthSq() < 1e-8) offset.set(0.55, 0.42, 1)
      offset.setLength(Math.max(distance, 0.4))
      camera.position.copy(controls.target).add(offset)
      camera.near = Math.max(0.05, radius / 80)
      camera.far = Math.max(80, radius * 40)
      camera.updateProjectionMatrix()
    }

    const applyFold = () => {
      const current = latest.current
      if (current.mathPoly.length < 3) return
      const faces = posePrism(current.mathPoly, current.depth, current.fold)
      for (const update of updaters) update(faces, center)
      if (userAimed) return
      let frontRadius = 0.2
      let fullRadius = 0.2
      for (const face of faces) {
        for (const p of face.corners) {
          const reach = Math.hypot(p.x - center.x, p.y - center.y, p.z - center.z)
          fullRadius = Math.max(fullRadius, reach)
          if (face.kind === 'front') frontRadius = Math.max(frontRadius, reach)
        }
      }
      const foldAmount = current.fold
      frameTo(frontRadius * 1.08 * foldAmount + fullRadius * (1 - foldAmount))
    }

    api.current = { rebuild, applyFold }
    rebuild()
    applyFold()

    let frame = 0
    const loop = () => {
      controls.update()
      renderer.render(scene, camera)
      frame = requestAnimationFrame(loop)
    }
    loop()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.dispose()
      for (const item of disposables) item.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      api.current = null
    }
  }, [])

  useEffect(() => {
    api.current?.rebuild()
    api.current?.applyFold()
  }, [mathPoly, depth, photo, sideColors])

  useEffect(() => {
    api.current?.applyFold()
  }, [fold])

  return <div ref={mountRef} className="preview-mount" />
}
