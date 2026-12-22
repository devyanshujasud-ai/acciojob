import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Radio,
  Trophy,
  ChartNoAxesColumn,
  Bell,
  ClipboardList,
  MessagesSquare,
  Sparkles,
  AudioLines,
  CircleUserRound,
} from 'lucide-react'
import { Crease } from './Crease.jsx'
import { Account } from './Account.jsx'
import { Alerts } from './Alerts.jsx'
import { Score } from './Score.jsx'
import { Feed } from './Feed.jsx'
import { CatchUp } from './CatchUp.jsx'
import { Predict } from './Predict.jsx'
import { Board } from './Board.jsx'
import { Ask } from './Ask.jsx'
import { Chat } from './Chat.jsx'
import { Scorecard } from './Scorecard.jsx'
import { Insights } from './Insights.jsx'
import { request } from './api.js'
import { useMatch } from './useMatch.js'
import './base.css'
import './score.css'
import './centre.css'
import './mobile.css'

const nav = {
  'Live match': Radio,
  Scorecard: ClipboardList,
  Insights: ChartNoAxesColumn,
  Leaderboard: Trophy,
}
const panels = { Commentary: AudioLines, 'Fan chat': MessagesSquare, 'Ask the match': Sparkles }
function App() {
  const { data, status, missed, clear, retry } = useMatch()
  const [page, go] = useState('Live match')
  const [tab, choose] = useState('Commentary')
  const [modal, open] = useState('')
  const [user, setUser] = useState(null)
  const close = () => open('')
  const login = () => open('account')
  useEffect(() => {
    const out = () => setUser(null)
    window.addEventListener('signedout', out)
    if (sessionStorage.getItem('krik-token'))
      request('/api/auth/me')
        .then((r) => setUser(r.user))
        .catch(out)
    return () => window.removeEventListener('signedout', out)
  }, [])
  const last = data?.balls.at(-1)
  return (
    <>
      <a href="#content" className="skip">
        Skip to match
      </a>
      <header>
        <div className="wrap header">
          <button
            className="brand"
            onClick={() => {
              go('Live match')
              choose('Commentary')
            }}
            aria-label="Krikbuzz Live home"
          >
            <img src="/mark.svg" alt="" />
            Krik<span>buzz</span>
          </button>
          <nav aria-label="Match views">
            {Object.entries(nav).map(([name, Icon]) => (
              <button
                key={name}
                aria-current={page === name ? 'page' : undefined}
                onClick={() => go(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="actions">
            <button className="icon" aria-label="Wicket alerts" onClick={() => open('alerts')}>
              <Bell />
            </button>
            <button className="signin" onClick={login}>
              {user && <CircleUserRound />}
              <span>{user?.name || 'Sign in'}</span>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" id="content">
        {status !== 'Live' && status !== 'Connecting' && (
          <div className="notice" role="status">
            {status}{' '}
            {last
              ? '· Saved score as of ' + new Date(last.timestamp).toLocaleTimeString()
              : '· Match unavailable'}
            <button onClick={retry}>Retry</button>
          </div>
        )}
        {!data ? (
          <div className="panel empty" role="status">
            Opening the match centre…
          </div>
        ) : (
          <>
            <Score balls={data.balls} status={status} />
            <div className="columns">
              <div className="primary">
                {page === 'Live match' && (
                  <section className="panel">
                    <div className="tabs">
                      {Object.entries(panels).map(([name, Icon]) => (
                        <button key={name} aria-pressed={tab === name} onClick={() => choose(name)}>
                          <Icon />
                          <span>{name}</span>
                        </button>
                      ))}
                    </div>
                    {tab === 'Commentary' && (
                      <Feed
                        balls={data.balls}
                        missed={missed.length}
                        catchUp={() => open('catch')}
                      />
                    )}
                    {tab === 'Fan chat' && <Chat chat={data.chat} user={user} login={login} />}
                    {tab === 'Ask the match' && (
                      <Ask key={last.cycle} ai={data.match.ai} cycle={last.cycle} />
                    )}
                  </section>
                )}
                {page === 'Scorecard' && <Scorecard key={last.cycle} balls={data.balls} />}
                {page === 'Insights' && (
                  <Insights key={last.cycle} balls={data.balls} summaries={data.summaries} />
                )}
                {page === 'Leaderboard' && <Board user={user} board={data.leaderboard} />}
              </div>
              <aside className="stack">
                <Predict ball={last} board={data.leaderboard} user={user} login={login} />
                <Crease balls={data.balls} />
                {page !== 'Leaderboard' && (
                  <Board user={user} board={data.leaderboard} go={() => go('Leaderboard')} />
                )}
              </aside>
            </div>
            <footer>
              Simulated T20 · Match {last.cycle} · Continuously replaying with new deliveries
            </footer>
          </>
        )}
      </main>
      {modal === 'account' && <Account user={user} setUser={setUser} close={close} />}
      {modal === 'alerts' && <Alerts close={close} />}
      {modal === 'catch' && (
        <CatchUp
          balls={data.balls}
          missed={missed}
          close={() => {
            clear()
            close()
          }}
        />
      )}
    </>
  )
}
if ('serviceWorker' in navigator)
  navigator.serviceWorker
    .register('/sw.js')
    .catch(() => console.warn('Offline caching unavailable'))
createRoot(document.querySelector('#root')).render(<App />)
