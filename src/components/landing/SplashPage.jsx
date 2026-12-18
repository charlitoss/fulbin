import { Trophy } from 'lucide-react'

// The three things people come to fulbin for. The first one is the main
// action (mint); the other two sit right under it with the same weight.
const ACTIONS = [
  { label: 'Armar partido', route: '#/nuevo', icon: <img src="/soccer-ball.svg" alt="" width="24" height="24" /> },
  { label: 'Pan y queso', route: '#/pan-y-queso', icon: <img src="/icons/teamflag-light.svg" alt="" width="28" height="28" /> },
  { label: 'Armar torneo', route: '#/torneo/nuevo', icon: <Trophy size={22} aria-hidden="true" /> },
]

export default function SplashPage({ onNavigate }) {
  return (
    <div className="splash-page">
      <div className="splash-content">
        <img
          src="/LOGO.svg"
          alt="Fulbin"
          className="splash-logo"
          width="234"
          height="79"
        />

        <div className="splash-card">
          <img
            src="/icons/cover.jpg"
            alt=""
            aria-hidden="true"
            className="splash-cover"
            width="318"
            height="187"
          />

          <h1 className="splash-headline">
            <span>Organizá el fulbito</span>
            <span>con amigos</span>
          </h1>

          <nav className="splash-actions" aria-label="Acciones principales">
            {ACTIONS.map((action, index) => (
              <button
                key={action.route}
                type="button"
                className={`splash-action${index === 0 ? ' splash-action--primary' : ''}`}
                onClick={() => onNavigate(action.route)}
              >
                <span className="splash-action-icon">{action.icon}</span>
                <span className="splash-action-label">{action.label}</span>
                <span className="btn-arrow" aria-hidden="true" />
              </button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  )
}
