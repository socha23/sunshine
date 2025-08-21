import * as SunCalc from 'suncalc'
import moment from 'moment-timezone'
import './App.css'

const LATITUTE = 52
const LONGITUDE = 21

// all angles in radians

const SUN_ANGULAR_DIAMETER = degToRad(0.533) // 0.0093 rad

interface Position {
  azimuth: number
  altitude: number
}

function getSunPosition(date: moment.Moment, p: Params): Position {
  const pos = SunCalc.getPosition(date.toDate(), p.latitude, p.longitude)
  return {azimuth: pos.azimuth, altitude: pos.altitude}
}


interface Windmill {
  position: Position
  angularDiameter: number
}

interface Params {
  windmill: Windmill
  latitude: number
  longitude: number
}

function getAngularDistance(p1: Position, p2: Position) {
  
  const dRa = p2.azimuth - p1.azimuth
  let cosTheta = Math.sin(p1.altitude) * Math.sin(p2.altitude) + Math.cos(p1.altitude) * Math.cos(p2.altitude) * Math.cos(dRa)
  cosTheta = Math.max(-1, Math.min(1, cosTheta))
  const theta = Math.acos(cosTheta)
  return theta
}

function displayPosition(p: Position) {
  return `az: ${radToDeg(p.azimuth)}', alt ${radToDeg(p.altitude)}'`
}

function isInShadow(date: moment.Moment, p: Params): boolean {
  const sunPos = getSunPosition(date, p)
  const distance = getAngularDistance(sunPos, p.windmill.position)
  const result = distance < SUN_ANGULAR_DIAMETER + p.windmill.angularDiameter
  //console.log(`DISTANCE ${radToDeg(distance)} at ${date}`)
  return result
}

function getMinutesInShadowOverDay(date: moment.Moment, p: Params) {
  let result = 0
  for (let i = 0; i < 24 * 60; i++) {
    const d = date.clone().add(i, "minute")
    if (isInShadow(d, p)) {
      result++
    }
  }
  return result

}

function getMinutesInShadowOverYear(p: Params): number {
  const beginningOfYear = moment().startOf("year").tz("Europe/Warsaw")
  let result = 0
  //fixme
  for (let i = 0; i < 24 * 60; i++) {
    const d = beginningOfYear.clone().add(i, "day")
    const minutesInShadow = getMinutesInShadowOverDay(d, p) 
    //console.log(`${d.format("YYYY-MM-DD")}: ${minutesInShadow} min`)
    result += minutesInShadow
  }
  return result
}


function radToDeg(rad: number) {
  return rad / Math.PI * 180
}

function degToRad(deg: number) {
  return deg * Math.PI / 180
}

function createWindmill(azimuth: number, p: {heightM: number, bladeLenM: number, distanceM: number}): Windmill {
  return {
    position: {
      azimuth: azimuth,
      altitude: Math.atan(p.heightM / p.distanceM)
    },
    angularDiameter: Math.atan(p.bladeLenM / p.distanceM)
  }
}

let maxDeg = 0
let maxVal = 0
let minDeg = 0
let minVal = 9999999999999999
console.log("Starting calculations")
for (let azDeg = 0; azDeg < 360; azDeg++) {
  const windmill = createWindmill(degToRad(azDeg), {heightM: 80, bladeLenM: 50, distanceM: 700})
  //console.log(`Windmill: diameter ${radToDeg(windmill.angularDiameter)}', altitude ${radToDeg(windmill.position.altitude)}`)
  const val = getMinutesInShadowOverYear({windmill: windmill, latitude: LATITUTE, longitude: LONGITUDE})
  console.log(`Azimuth ${azDeg}: ${val} minutes (${(val / 60).toFixed()} h)`)
  if (val > maxVal) {
    maxVal = val
    maxDeg = azDeg
  } 
  if (val < minVal) {
    minVal = val
    minDeg = azDeg
  } 
}
console.log(`Best case: ${minVal} minutes at azimuth ${minDeg}`)
console.log(`Worst case: ${maxVal} minutes at azimuth ${maxDeg}`)

function App() {
      return <div>Moving shadow, check console</div>
}

export default App
