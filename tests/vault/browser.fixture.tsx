import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DigitalVault } from '../../shared/DigitalVault';

let finishDownload: (() => void) | undefined;
const testWindow = window as Window & {
  finishDownload?: () => void;
  aborted: boolean;
  attempts: number;
  clicks: number;
  bodyStarted: number;
};
testWindow.aborted = false;
testWindow.attempts = 0;
testWindow.clicks = 0;
testWindow.bodyStarted = 0;
testWindow.finishDownload = () => finishDownload?.();
HTMLAnchorElement.prototype.click = function() {
  if (this.download) testWindow.clicks++;
};

async function transport(url: string, options: RequestInit) {
  if (!url.includes('download_id=')) {
    return Response.json({
      files: [{ id: 1, folder_id: null, original_name: 'private.txt', mime_type: 'text/plain', file_url: '', file_size: 4, uploader_name: 'Fixture', created_at: '2026-11-28' }],
    });
  }
  testWindow.attempts++;
  testWindow.aborted = false;
  options.signal?.addEventListener('abort', () => { testWindow.aborted = true; }, { once: true });
  const response = new Response('late');
  response.blob = async () => {
    testWindow.bodyStarted++;
    await new Promise<void>(resolve => { finishDownload = resolve; });
    return new Blob(['late']);
  };
  return response;
}

function TestPage() {
  const [generation, setGeneration] = useState(1);
  const [signedIn, setSignedIn] = useState(true);
  return <>
    <button onClick={() => {
      window.dispatchEvent(new Event('attaie-vault-session-ending'));
    }}>Start logout</button>
    <button onClick={() => setSignedIn(false)}>Leave vault</button>
    <button onClick={() => setGeneration(generation + 1)}>Switch account</button>
    {signedIn && <DigitalVault sessionKey={String(generation)} transport={transport} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<TestPage />);
