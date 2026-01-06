'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import FastCaptureModal from '@/components/FastCaptureModal';
import { useTodayViewStore } from '@/lib/store';

export default function QuickAddButton() {
  const [showModal, setShowModal] = useState(false);
  const fetchTodayView = useTodayViewStore((state) => state.fetchTodayView);

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="fixed bottom-8 right-8 w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg hover:bg-primary-700 flex items-center justify-center z-50 transition-transform hover:scale-110"
        title="Quick Add"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showModal && (
        <FastCaptureModal
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            setShowModal(false);
            fetchTodayView();
          }}
        />
      )}
    </>
  );
}

