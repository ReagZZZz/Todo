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
        <h1>Cette page ne s’affiche pas</h1>
        <p>Une erreur est survenue. Vos données enregistrées sont conservées.</p>
        <p className="actions">
          <button type="button" className="bouton" onClick={() => location.replace('/gestion?')}>
            Rouvrir Diétia
          </button>
        </p>
      </div>
    );
  }
}
