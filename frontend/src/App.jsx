import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import ModelInfo from './pages/ModelInfo'
import TestedResults from './pages/TestedResults'
import ChatWidget from './components/ChatWidget'

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/model-info" element={<ModelInfo />} />
        <Route path="/tested-results" element={<TestedResults />} />
      </Routes>
      <ChatWidget />
    </>
  )
}
