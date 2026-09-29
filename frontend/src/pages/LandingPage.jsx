import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePatient } from '../context/PatientContext';
import heroImage from '../assets/landing-hero.jpg';

export default function LandingPage() {
  const { savePatient } = usePatient();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    patient_id: `SS-${Date.now()}`,
    patient_name: '',
    age: '',
    gender: 'Other',
    date: new Date().toISOString().split('T')[0],
  });

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.patient_name || !formData.age) return;
    savePatient(formData);
    navigate('/home');
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center overflow-hidden">
      {/* BACKGROUND IMAGE */}
      <img
        src={heroImage}
        alt="Dermoscopic analysis background"
        className="absolute inset-0 w-full h-full object-cover z-0"
      />
      {/* DARK OVERLAY */}
      <div className="absolute inset-0 bg-black/30 z-0"></div>

      {/* FOREGROUND CONTENT */}
      <div className="relative z-10 w-full px-4 py-8 flex flex-col items-center">

        {/* OVERLAY TEXT */}
        <div className="text-center mb-8">
          <h1 className="text-white text-5xl md:text-6xl font-extrabold tracking-tight mb-3 drop-shadow-lg">
            Skin Sight
          </h1>
          <p className="text-white text-lg md:text-xl font-medium drop-shadow-md">
            AI-powered dermoscopic skin lesion analysis
          </p>
        </div>

        {/* SIGN-UP FORM */}
        <div className="w-full max-w-[450px]">
          <div className="bg-white py-8 px-6 shadow-xl border border-gray-100 rounded-xl sm:px-10">

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="patient_id" className="block text-sm font-medium text-gray-700">
                  Patient ID
                </label>
                <div className="mt-1">
                  <input
                    id="patient_id"
                    name="patient_id"
                    type="text"
                    required
                    value={formData.patient_id}
                    onChange={handleChange}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#164176] focus:border-[#164176] sm:text-sm bg-gray-50"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="patient_name" className="block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <div className="mt-1">
                  <input
                    id="patient_name"
                    name="patient_name"
                    type="text"
                    required
                    value={formData.patient_name}
                    onChange={handleChange}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#164176] focus:border-[#164176] sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="age" className="block text-sm font-medium text-gray-700">
                    Age
                  </label>
                  <div className="mt-1">
                    <input
                      id="age"
                      name="age"
                      type="number"
                      required
                      min="0"
                      max="120"
                      value={formData.age}
                      onChange={handleChange}
                      className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#164176] focus:border-[#164176] sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
                    Gender
                  </label>
                  <div className="mt-1">
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-[#164176] focus:border-[#164176] sm:text-sm rounded-md shadow-sm border bg-white"
                    >
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700">
                  Date
                </label>
                <div className="mt-1">
                  <input
                    id="date"
                    name="date"
                    type="date"
                    required
                    value={formData.date}
                    onChange={handleChange}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[#164176] focus:border-[#164176] sm:text-sm"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#0b2540] hover:bg-[#10335c] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#164176] transition-colors"
                >
                  Start Session
                </button>
              </div>
            </form>
          </div>

          <div className="mt-6 text-center px-4">
            <p className="text-xs text-gray-200/90 leading-relaxed font-medium drop-shadow-md">
              Research prototype — not a medical device.<br className="hidden sm:block" />
              Not a substitute for professional medical advice.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
