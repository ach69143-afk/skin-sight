import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UploadZone from '../components/UploadZone';
import { predict } from '../api/predict';
import { useChat } from '../context/ChatContext';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { setResult } = useChat();

  const handleFileSelect = (selectedFile) => {
    setFile(selectedFile);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setResult(null);
    setError(null);
  };

  const handleClear = () => {
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await predict(file);
      data.original_image_url = previewUrl;
      
      // Convert original file to base64 for report generation
      const reader = new FileReader();
      reader.onloadend = () => {
        data.original_image_base64 = reader.result;
        setResult(data);
        navigate('/results');
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(err.message || 'An error occurred during analysis.');
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#0b2540] mb-2">Upload Image</h1>
        <p className="text-gray-500">
          Upload a dermoscopic image for AI-driven classification and explainability analysis.
        </p>
      </div>

      <UploadZone
        file={file}
        previewUrl={previewUrl}
        isLoading={isLoading}
        error={error}
        onFileSelect={handleFileSelect}
        onClear={handleClear}
        onAnalyze={handleAnalyze}
      />
    </div>
  );
}
