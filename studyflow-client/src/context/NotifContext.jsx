import { createContext, useContext, useReducer } from 'react'

const NotifContext = createContext(null)

const initialState = {
  queue: [],
  unreadCount: 0,
  showMotivationPopup: false,
  motivationQuote: null,
}

function notifReducer(state, action) {
  switch (action.type) {
    case 'ADD_NOTIF':
      return {
        ...state,
        queue: [action.notif, ...state.queue].slice(0, 50),
        unreadCount: state.unreadCount + 1,
      }
    case 'MARK_ALL_READ':
      return { ...state, unreadCount: 0 }
    case 'CLEAR_ALL':
      return { ...state, queue: [], unreadCount: 0 }
    case 'SHOW_MOTIVATION':
      return { ...state, showMotivationPopup: true, motivationQuote: action.quote }
    case 'HIDE_MOTIVATION':
      return { ...state, showMotivationPopup: false, motivationQuote: null }
    default:
      return state
  }
}

export function NotifProvider({ children }) {
  const [state, dispatch] = useReducer(notifReducer, initialState)

  const addNotif = (notif) => {
    dispatch({ type: 'ADD_NOTIF', notif: { ...notif, id: Date.now(), timestamp: new Date().toISOString() } })
  }

  const showMotivation = (quote) => dispatch({ type: 'SHOW_MOTIVATION', quote })
  const hideMotivation = () => dispatch({ type: 'HIDE_MOTIVATION' })

  return (
    <NotifContext.Provider value={{ ...state, dispatch, addNotif, showMotivation, hideMotivation }}>
      {children}
    </NotifContext.Provider>
  )
}

export function useNotif() {
  const ctx = useContext(NotifContext)
  if (!ctx) throw new Error('useNotif must be used within NotifProvider')
  return ctx
}
