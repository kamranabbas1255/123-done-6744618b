import React from 'react';
import { Navigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function Home() {
  // Direct redirect to Inbox as the main entry point
  return <Navigate to={createPageUrl('Inbox')} replace />;
}