import React from 'react';

const NextGenLogo = ({ size = '28px', showSubtext = false, dark = false, className = '' }) => {
  const textColor = dark ? '#0f172a' : 'currentColor';
  
  return (
    <div className={`nextgen-logo-container ${className}`} style={{ fontSize: size, display: 'inline-flex', flexDirection: 'column' }}>
      <style>{`
        .nextgen-logo-wordmark {
          display: flex;
          align-items: baseline;
          line-height: 1;
          position: relative;
          font-family: 'Arial Black', 'Helvetica Neue', sans-serif;
          user-select: none;
        }

        .nextgen-logo-N-wrap {
          position: relative;
          display: inline-block;
        }

        .nextgen-logo-N {
          font-size: 1em;
          font-weight: 900;
          background: linear-gradient(175deg, #FFE566 0%, #D4A000 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          display: inline-block;
          line-height: 1;
          margin-right: -0.03em;
        }

        /* Pulse dot and rings */
        .nextgen-logo-pulse-wrap {
          position: absolute;
          top: 0.053em;
          right: -0.035em;
          width: 0.125em;
          height: 0.125em;
        }

        .nextgen-logo-pulse-core {
          width: 100%;
          height: 100%;
          background: #FFE566;
          border-radius: 50%;
          position: absolute;
          top: 0; left: 0;
          box-shadow: 0 0 0.07em rgba(245,196,0,0.9);
        }

        .nextgen-logo-pulse-ring {
          position: absolute;
          top: 50%; left: 50%;
          transform: translate(-50%, -50%);
          border: 0.016em solid #F5C400;
          border-radius: 50%;
          width: 100%; height: 100%;
          animation: nextgenLogoPulseRing 2.2s ease-out infinite;
        }

        .nextgen-logo-pulse-ring:nth-child(2) { animation-delay: 0.75s; }
        .nextgen-logo-pulse-ring:nth-child(3) { animation-delay: 1.5s; }

        @keyframes nextgenLogoPulseRing {
          0%   { width: 100%; height: 100%; opacity: 0.85; }
          100% { width: 450%; height: 450%; opacity: 0; }
        }

        .nextgen-logo-ext {
          font-size: 0.8em;
          font-weight: 900;
          letter-spacing: -0.03em;
          line-height: 1;
        }

        .nextgen-logo-gen {
          font-size: 0.8em;
          font-weight: 900;
          background: linear-gradient(175deg, #FFE566 0%, #D4A000 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          letter-spacing: -0.03em;
          line-height: 1;
        }

        .nextgen-logo-divider {
          height: 0.013em;
          background: linear-gradient(90deg, transparent, rgba(245,196,0,0.4) 20%, rgba(245,196,0,0.4) 80%, transparent);
          margin: 0.09em 0 0.07em 0;
          border-radius: 0.01em;
        }

        .nextgen-logo-sub {
          font-family: 'Helvetica Neue', Arial, sans-serif;
          font-weight: 300;
          font-size: 0.107em;
          color: #888;
          letter-spacing: 0.06em;
          text-align: left;
        }
      `}</style>
      <div className="nextgen-logo-wordmark">
        <div className="nextgen-logo-N-wrap">
          <span className="nextgen-logo-N">N</span>
          <div className="nextgen-logo-pulse-wrap">
            <div className="nextgen-logo-pulse-ring"></div>
            <div className="nextgen-logo-pulse-ring"></div>
            <div className="nextgen-logo-pulse-ring"></div>
            <div className="nextgen-logo-pulse-core"></div>
          </div>
        </div>
        <span className="nextgen-logo-ext" style={{ color: textColor }}>ext</span>
        <span className="nextgen-logo-gen">Gen</span>
      </div>
      {showSubtext && (
        <>
          <div className="nextgen-logo-divider"></div>
          <div className="nextgen-logo-sub">AI PLATFORM</div>
        </>
      )}
    </div>
  );
};

export default NextGenLogo;
