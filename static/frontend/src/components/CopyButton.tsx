import { useEffect, useRef, useState } from 'react';

interface CopyButtonProps {
  text: string;
  ariaLabel: string;
  label?: string;
}

function legacyCopyText(text: string): boolean {
  const prevFocus = document.activeElement as HTMLElement | null;
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(area);
  area.select();
  try {
    return document.execCommand('copy');
  } finally {
    area.remove();
    prevFocus?.focus({ preventScroll: true });
  }
}

export function CopyButton({ text, ariaLabel, label = 'Copy fix' }: CopyButtonProps) {
  const [statusMsg, setStatusMsg] = useState('');
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);
  const lastMsgRef = useRef('');

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  async function handleCopy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = legacyCopyText(text);
    }

    let msg = ok ? 'Copied' : 'Copy failed';
    if (msg === lastMsgRef.current) msg += '\u00A0';
    lastMsgRef.current = msg;

    window.clearTimeout(timerRef.current);
    setStatusMsg(msg);
    setVisible(true);
    timerRef.current = window.setTimeout(() => {
      setVisible(false);
      setStatusMsg('');
    }, 2000);
  }

  return (
    <span className="copy-wrap">
      <button type="button" className="btn btn-secondary" aria-label={ariaLabel} onClick={handleCopy}>
        {label}
      </button>
      <span className="copy-status" role="status" data-visible={visible}>
        {statusMsg}
      </span>
    </span>
  );
}
