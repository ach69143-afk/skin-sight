import React, { createContext, useContext, useState, useEffect } from 'react';

const PatientContext = createContext();

export const usePatient = () => {
  const context = useContext(PatientContext);
  if (!context) {
    throw new Error('usePatient must be used within a PatientProvider');
  }
  return context;
};

export const PatientProvider = ({ children }) => {
  const [patient, setPatient] = useState(() => {
    const saved = sessionStorage.getItem('patientContext');
    return saved ? JSON.parse(saved) : null;
  });

  const savePatient = (data) => {
    setPatient(data);
    sessionStorage.setItem('patientContext', JSON.stringify(data));
  };

  const clearPatient = () => {
    setPatient(null);
    sessionStorage.removeItem('patientContext');
  };

  return (
    <PatientContext.Provider value={{ patient, savePatient, clearPatient }}>
      {children}
    </PatientContext.Provider>
  );
};
