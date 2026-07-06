import { useState } from 'react'

// Renders the MSU seal from /public/msu-seal.webp, with a graceful
// "MSU" fallback if the image file hasn't been added yet.
export default function Seal({ size = 120, glow = false }) {
  const [ok, setOk] = useState(true)
  return (
    <div className={`seal${glow ? ' seal-glow' : ''}`} style={{ width: size, height: size }}>
      {ok
        ? <img src="/msu-seal.webp" alt="MSU Seal" onError={() => setOk(false)} />
        : <span className="seal-fallback" style={{ fontSize: size * 0.26 }}>MSU</span>}
    </div>
  )
}
