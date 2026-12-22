import { Component, type ReactNode } from 'react';

/** Une page qui plante le dit, au lieu de laisser un écran blanc. Les autres pages restent accessibles. */
export class Safety extends Component<{ className?: string; children: ReactNode }> {
  state = { stopped: false };

  static getDerivedStateFromError() {
    return { stopped: true };
  }

  render() {
    if (!this.state.stopped) return this.props.children;
    return (
      <div className={this.props.className} role="alert">
        <h1>Cette page s’est arrêtée</h1>
        <p>Une erreur est survenue. Ce qui était enregistré l’est toujours.</p>
        <p className="actions">
          <button type="button" className="bouton" onClick={() => location.replace('/gestion?')}>
            Rouvrir Diétia
          </button>
        </p>
      </div>
    );
  }
}
