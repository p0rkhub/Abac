import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource/space-mono'
import '@fontsource/space-mono/700.css'
import '@fontsource/syne'
import '@fontsource/syne/600.css'
import '@fontsource/syne/700.css'
import '@fontsource/syne/800.css'
import ScientificCalculator from './scientific_calculator.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ScientificCalculator />
  </React.StrictMode>
)
