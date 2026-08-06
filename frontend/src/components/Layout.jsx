import React from 'react';
import Sidebar from './Sidebar';

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen bg-[#f7f8fa]">
      <Sidebar />
      <main className="flex-1 flex flex-col relative overflow-y-auto h-screen">
        <div className="flex-1 max-w-6xl w-full mx-auto px-8 py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
