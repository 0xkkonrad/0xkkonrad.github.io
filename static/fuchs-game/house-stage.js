import * as T from './vendor/three.module.min.js'
import { group, cyl, box, ball, bake, sides, gold } from './models.js'
import { house } from './dom-welecki.js'
import { hallModel } from './hall-design.js'
import { houseShield } from './shield.js'
import { dressCap } from './regalia.js'

// A small landscaped base under the same building and flag used in the garden.
function grounds(parent, matte) {
  const bed = group(parent, 0, 0, -3)
  const disc = (color,y,r,h) => {
    const layer = cyl(bed,color,0,y,0,r,r-.05,h,68)
    layer.scale.z=.87
  }
  disc(0x102329,-.73,9.94,.37)
  disc(0xc69b54,-.54,10,.085)
  disc(0x1d3c36,-.31,9.96,.4)
  disc(0xffcc79,-.105,9.98,.065)
  disc(0x456b4b,-.01,9.91,.16)
  for (let j=0;j<7;j++) for(let i=-1;i<=1;i++) {
    box(bed, [0xb69b77,0xcab497,0xd1bb93][(i+j+1)%3],i*.96,.083,5.47+j*.46,.934,.052,.428)
  }
  for(const s of sides) {
    for(let i=0;i<5;i++) {
      const x=s*(2.18+i*.9), z=4.46+.33*Math.sin(i)
      cyl(bed,0x263e35,x,.12,z,.88,.86,.075)
      ball(bed,i%2 ? 0x356145 : 0x468251,x,.45,z,.73,.68,.76)
      for(let f=0;f<4;f++){
        const a=i*2+f*1.52
        ball(bed,f%2?0xf8d9ad:0xcc6358,x+.53*Math.cos(a),.89+.12*Math.sin(a),z+.53*Math.sin(a),.15)
      }
    }
    for (const [x,z,height] of [[7.59,2.4,4.35],[8.47,.84,3.2],[7.38,-4.26,5.25],[5.16,-5.95,4.3]]) {
      const a=s*x
      cyl(bed,0x254532,a,.11,z,.91,.94,.06)
      cyl(bed,0x59402c,a,.58,z,.13,.19,1.08)
      for(let j=0;j<3;j++)
        cyl(bed,[0x194137,0x296044,0x407951][j],a,(.4+j*.185)*height,z,.016,(.22-.037*j)*height,.48*height,11)
    }
    const x=s*1.98,z=6.01
    cyl(bed,0x233333,x,.28,z,.19,.3,.43)
    cyl(bed,0x242a34,x,1.13,z,.075,.097,1.4)
    for (const h of [1.73,2.41])cyl(bed,0x3c3530,x,h,z,.29,.26,.12,7)
    cyl(bed,0xffdb7d,x,2.08,z,.248,.18,.59,7)
    cyl(bed,0x273431,x,2.59,z,.055,.34,.31,7)
    ball(bed,gold,x,2.8,z,.077)
    for(let i=0;i<4;i++)box(bed,0x4c3a28,x+.164*Math.cos(i*1.57),2.08,z+.164*Math.sin(i*1.57),.048,.62,.048)
  }
  bake(bed).material=matte
}

// Width, height, centre Y, camera pitch and initial rotation in model space.
const framing = {
  exterior:[21.3,18.9,5.12,.305,-.39],
  hall:[9.6,8.05,1.63,.405,-.43],
  crest:[1.49,1.52,0,.03,-.12],
  hat:[.94,.84,.105,.57,-.41],
}

export function mountHouse(canvas) {
  let renderer
  try {
    renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  } catch {
    canvas.dataset.unavailable='true'
    return {update(){},turn(){},zoom(){},dispose(){}}
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
  const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const sun=new T.DirectionalLight(0xffeed4,2.04)
  sun.position.set(-5,9,7)
  const edge=new T.DirectionalLight(0xffdaa4,1.24)
  edge.position.set(1,4,-6)
  scene.add(sun,edge,new T.HemisphereLight(0xf0f6ff,0xd4bfa4,1.92))
  const root=group(scene)
  let frame=0, last=-Infinity, active=true, disposed=false
  let view, cache, pending, wave, yaw, targetYaw, pitch, zoomed=false
  let zoom=1, initialPitch, cameraY, targetY

  function clear() {
    const materials = new Set()
    root.traverse(node=>{
      node.geometry?.dispose()
      if(node.material && node.material!==matte)materials.add(node.material)
    })
    for(const material of materials) {
      material.map?.dispose()
      material.dispose()
    }
    root.clear()
    wave=null
  }

  function build(d) {
    clear()
    const model=group(root)
    if(view==='exterior') {
      model.position.z=3
      wave=house(model,matte,false,d.house===0 ? null : d)
      grounds(model,matte)
      if(d.flag===3)wave=null
    } else if(view==='hall')hallModel(model,matte,d)
    else {
      if(view==='crest')houseShield(model,0,0,0,1,d)
      if(view==='hat') {
        const cap=dressCap(model,d,{hat:d.hat,colors:d.colors.map(c=>parseInt(c.slice(1),16))})
        cap.position.set(0,0,0)
      }
      bake(model).material=matte
    }
  }

  const follow=(a,b)=>motion.matches || Math.abs(b-a)<.001 ? b : a+(b-a)*.32
  function request() {
    if(!frame && !disposed && active)frame=requestAnimationFrame(draw)
  }
  function draw(now) {
    frame=0
    if(!active || disposed || !view || !canvas.width || !canvas.height)return
    if(now-last<32 && !pending){request();return}
    last=now
    if(pending) {
      build(pending)
      pending=null
    }
    const [width,height,y]=framing[view]
    const aspect=canvas.width/canvas.height
    const scale=zoomed? (view==='exterior'?1.54:1.27) : 1
    targetY=zoomed && view==='exterior'?4.88:y
    const tilt=zoomed?({exterior:.14,hat:1.09,hall:.61,crest:0})[view]:initialPitch
    yaw=follow(yaw,targetYaw)
    pitch=follow(pitch,tilt)
    zoom=follow(zoom,scale)
    cameraY=follow(cameraY,targetY)
    camera.top=Math.max(height,width/aspect)*.5/zoom
    camera.bottom=-camera.top
    camera.right=camera.top*aspect
    camera.left=-camera.right
    camera.updateProjectionMatrix()
    camera.position.set(0,cameraY+35*Math.sin(pitch),35*Math.cos(pitch))
    camera.lookAt(0,cameraY,0)
    root.rotation.y=yaw
    wave?.(motion.matches?0:now/1000)
    renderer.render(scene,camera)
    if((wave && !motion.matches) || yaw!==targetYaw || pitch!==tilt || scale!==zoom || cameraY!==targetY)request()
  }

  const resize=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const scale=Math.min(1450/Math.max(w,h),Math.max(devicePixelRatio,1.7))
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    request()
  })
  resize.observe(canvas)
  const visible=new IntersectionObserver(([e])=>{
    active=e.isIntersecting
    if(active)request()
  })
  visible.observe(canvas)
  motion.addEventListener('change',request)
  return {
    update(d,section) {
      const next=framing[section]?section:'exterior'
      if(next!==view){
        view=next
        canvas.dataset.view=view
        const sizes=framing[view]
        cameraY=sizes[2]
        initialPitch=pitch=sizes[3]
        targetYaw=yaw=sizes[4]
        zoomed=false
        zoom=1
      }
      const key=view+JSON.stringify(d)
      if(key===cache)return
      cache=key
      pending=d
      request()
    },
    turn(step,instant=false) {
      targetYaw+=step
      if(instant)yaw=targetYaw
      request()
    },
    zoom() {
      zoomed=!zoomed
      request()
    },
    snapshot() {
      // Render a fresh transparent frame without preserving the drawing buffer
      // between frames. This works even on mobile where the stage is small.
      const {width,height}=canvas
      renderer.setSize(1440,1440,false)
      cancelAnimationFrame(frame)
      last=-Infinity
      draw(performance.now())
      const image=canvas.toDataURL('image/png')
      renderer.setSize(width,height,false)
      request()
      return image
    },
    dispose() {
      disposed=true
      cancelAnimationFrame(frame)
      resize.disconnect()
      visible.disconnect()
      motion.removeEventListener('change',request)
      clear()
      matte.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
