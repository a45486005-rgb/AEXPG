import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Generator from './components/Generator';
import PaymentPage from './components/PaymentPage';

export default function App() {
  return (
    <Router>
      <div className="fixed inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="mesh-ball w-[500px] h-[500px] bg-indigo-600 top-[-100px] left-[-100px]"></div>
        <div className="mesh-ball w-[400px] h-[400px] bg-pink-500 bottom-[-50px] right-[10%]"></div>
        <div className="mesh-ball w-[300px] h-[300px] bg-cyan-500 top-[20%] right-[-50px]"></div>
      </div>
      <Routes>
        <Route path="/" element={<Generator />} />
        <Route path="/pay" element={<PaymentPage />} />
      </Routes>
    </Router>
  );
}


