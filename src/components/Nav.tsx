export function Nav(props: { current: 'home' | 'progress'; onChange: () => void }) {
  const tab = (name: 'home' | 'progress', label: string) => {
    const current = props.current === name
    return (
      <button aria-current={current ? 'page' : undefined} onClick={() => !current && props.onChange()}>
        {label}
      </button>
    )
  }
  return (
    <nav className="nav">
      {tab('home', 'Today')}
      {tab('progress', 'Progress')}
    </nav>
  )
}
