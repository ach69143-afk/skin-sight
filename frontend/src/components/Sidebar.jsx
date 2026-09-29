import React from 'react';
import { NavLink } from 'react-router-dom';
import { usePatient } from '../context/PatientContext';

export default function Sidebar() {
  const { patient } = usePatient();

  const navItems = [
    { name: 'Home', path: '/home', icon: '🏠' },
    { name: 'Upload Image', path: '/upload', icon: '📸' },
    { name: 'Results', path: '/results', icon: '📋' },
    { name: 'Explainability', path: '/explainability', icon: '🔍' },
    { name: 'Ask Chatbot', path: '/chat', icon: '💬' },
    { name: 'Download Report', path: '/report', icon: '📄' },
    { name: 'Tested Results', path: '/tested-results', icon: '🧪' },
    { name: 'How to Use', path: '/how-to-use', icon: '❓' },
    { name: 'Settings', path: '/settings', icon: '⚙️' },
  ];

  return (
    <aside className="w-64 bg-[#0b2540] text-white flex flex-col min-h-screen border-r border-[#164176] shadow-lg sticky top-0 h-screen">
      <div className="p-6 border-b border-[#164176]">
        <h1 className="text-xl font-bold tracking-tight mb-1">Skin Sight</h1>
        <p className="text-xs text-blue-200">Clinical Analysis Platform</p>
      </div>
      
      {patient && (
        <div className="px-6 py-4 bg-[#10335c] border-b border-[#164176]">
          <p className="text-xs uppercase tracking-wider text-blue-300 font-semibold mb-2">Active Patient</p>
          <p className="text-sm font-medium">{patient.patient_name}</p>
          <p className="text-xs text-blue-200">ID: {patient.patient_id}</p>
        </div>
      )}

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                isActive 
                  ? 'bg-[#164176] text-white shadow-sm' 
                  : 'text-blue-100 hover:bg-[#10335c] hover:text-white'
              }`
            }
          >
            <span className="text-lg">{item.icon}</span>
            {item.name}
          </NavLink>
        ))}
      </nav>
      
      <div className="p-4 border-t border-[#164176] text-center">
        <p className="text-[10px] text-blue-300 leading-tight">
          Research prototype — not a medical device.
        </p>
      </div>
    </aside>
  );
}
