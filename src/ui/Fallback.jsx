import { Component } from "react";
import { t } from "../i18n.js";
import { isWebglError } from "../webgl.js";

// Shown instead of a blank page when the 3D world cannot start, or when something else breaks.
export function Fallback({ reason }) {
  const webgl = reason === "webgl";
  return (
    <main className="fallback" role="alert">
      <div className="sheet">
        <span className="eyebrow">BLUE STRAIT</span>
        <h2>{webgl ? t("Your browser can't run WebGL yet") : t("Something went wrong")}</h2>
        {webgl ? (
          <>
            <p>{t("Blue Strait draws its islands and aircraft with WebGL. Try one of these, then reload:")}</p>
            <ul>
              <li>{t("Turn on hardware acceleration in your browser settings.")}</li>
              <li>{t("Update your browser, or open the game in a current Chrome, Edge, Firefox or Safari.")}</li>
              <li>{t("Close other tabs with 3D content; the graphics card may be out of contexts.")}</li>
            </ul>
          </>
        ) : (
          <p>{t("The game hit an error it could not recover from. Your progress is saved on this device.")}</p>
        )}
        <button type="button" className="go" onClick={() => location.reload()}>{t("Reload")}</button>
      </div>
    </main>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { reason: null }; }
  static getDerivedStateFromError(error) { return { reason: isWebglError(error) ? "webgl" : "error" }; }
  componentDidCatch(error) { console.error(error); }
  render() { return this.state.reason ? <Fallback reason={this.state.reason} /> : this.props.children; }
}
