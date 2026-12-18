import { useEffect, useState } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import { useAuthSession } from '../../auth/useAuthSession'
import PanYQuesoDraft, { EMPTY_DRAFT, draftPhase } from '../panyqueso/PanYQuesoDraft'
import { parseNames, addNames, shareText } from '../../utils/panYQueso'
import { appBaseUrl, openWhatsApp } from '../../utils/share'

const STORAGE_KEY = 'fulbin:pan-y-queso'
const TEAM_NAMES = { blanco: 'Blanco', oscuro: 'Oscuro' }

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved && Array.isArray(saved.players) && saved.draft) return saved
  } catch {}
  return { players: [], step: 'lista', draft: { ...EMPTY_DRAFT } }
}

// Standalone "pan y queso": no match needed. Write (or paste) who's playing,
// pick two captains, they walk off pan y queso and take turns choosing.
function PanYQuesoPage() {
  const { user } = useAuthSession()
  const roster = useQuery(api.players.myRoster, user ? {} : 'skip')
  const [saved, setSaved] = useState(loadSaved)
  const [input, setInput] = useState('')
  const { players, step, draft } = saved

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
    } catch {}
  }, [saved])

  const update = (patch) => setSaved((s) => ({ ...s, ...patch }))

  const addFromText = (text) => {
    const names = parseNames(text)
    if (!names.length) return
    update({ players: addNames(players, names) })
    setInput('')
  }

  const handlePaste = (e) => {
    const text = e.clipboardData?.getData('text') || ''
    if (/[\n,;]/.test(text.trim())) {
      e.preventDefault()
      addFromText(text)
    }
  }

  const removePlayer = (id) => update({ players: players.filter((p) => p.id !== id) })

  const added = new Set(players.map((p) => p.name.toLowerCase()))
  const rosterSuggestions = (roster || [])
    .filter((p) => p.activo !== false && !added.has(p.nombre.toLowerCase()))

  const inDraft = step === 'draft'
  const phase = inDraft ? draftPhase(draft, players.length) : null
  const heading = !inDraft ? 'Pan y queso' : phase === 'listo' ? 'Equipos' : phase === 'capitanes' ? 'Capitanes' : 'Pan y queso'

  return (
    <div className="my-matches-page pyq-page">
      <div className="my-matches-header">
        <h2>{heading}</h2>
        {!inDraft && players.length > 0 && <span className="count-chip">{players.length}</span>}
      </div>

      {!inDraft && (
        <div className="pyq-card">
          <form
            className="pyq-add form-group"
            onSubmit={(e) => {
              e.preventDefault()
              addFromText(input)
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
              placeholder="Nombre"
              maxLength={200}
              aria-label="Nombre del jugador"
            />
            <button type="submit" className="btn btn-secondary" disabled={!input.trim()}>
              Agregar
            </button>
          </form>

          {players.length > 0 && (
            <ul className="pyq-chips">
              {players.map((p) => (
                <li key={p.id} className="pyq-chip">
                  <span className="pyq-chip-name">{p.name}</span>
                  <button
                    type="button"
                    className="pyq-chip-remove"
                    onClick={() => removePlayer(p.id)}
                    aria-label={`Sacar a ${p.name}`}
                  >
                    <img src="/icons/removeplayer.svg" alt="" width="20" height="20" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {rosterSuggestions.length > 0 && (
            <div className="pyq-roster">
              <p className="pyq-roster-label">Tus jugadores</p>
              <ul className="pyq-chips">
                {rosterSuggestions.map((p) => (
                  <li key={p._id}>
                    <button
                      type="button"
                      className="pyq-chip pyq-chip--add"
                      onClick={() => update({ players: addNames(players, [p.nombre]) })}
                    >
                      <img src="/icons/plus.svg" alt="" width="14" height="14" />
                      <span className="pyq-chip-name">{p.nombre}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg btn-full"
            disabled={players.length < 2}
            onClick={() => update({ step: 'draft', draft: { ...EMPTY_DRAFT } })}
          >
            Elegir capitanes
          </button>
        </div>
      )}

      {inDraft && (
        <div className="pyq-card">
          <PanYQuesoDraft
            players={players}
            teamNames={TEAM_NAMES}
            state={draft}
            onChange={(next) => update({ draft: next })}
            onBack={() => update({ step: 'lista', draft: { ...EMPTY_DRAFT } })}
            renderDone={(teams) => (
              <button
                type="button"
                className="btn btn-primary btn-lg btn-full"
                onClick={() =>
                  openWhatsApp(
                    shareText({
                      teams,
                      names: Object.fromEntries(players.map((p) => [p.id, p.name])),
                      teamNames: TEAM_NAMES,
                      url: `${appBaseUrl()}#/pan-y-queso`,
                    })
                  )
                }
              >
                <img src="/icons/compartir-icon.svg" alt="" width="20" height="20" />
                Compartir
              </button>
            )}
          />
        </div>
      )}
    </div>
  )
}

export default PanYQuesoPage
