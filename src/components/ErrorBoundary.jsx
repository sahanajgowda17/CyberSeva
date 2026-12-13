import React from "react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("CyberSeva render error:", error, info);
  }

  handleReset = () => {
    try {
      sessionStorage.removeItem("cyberseva_victim_state_v1");
    } catch {
      // ignore
    }
    window.location.hash = "overview";
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="main-content" style={{ maxWidth: 680, margin: "40px auto", padding: "0 20px" }}>
          <div className="card stack lv-critical">
            <span className="label">Application recovery</span>
            <h1>Something went wrong while rendering CyberSeva</h1>
            <p className="small">
              If you are experiencing an urgent financial cyber fraud, call <strong>1930</strong> immediately or file directly at{" "}
              <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">
                cybercrime.gov.in
              </a>.
            </p>
            {this.state.error && (
              <pre className="draft">{String(this.state.error.message || this.state.error)}</pre>
            )}
            <div className="row">
              <button type="button" className="btn accent" onClick={this.handleReset}>
                Reset session and reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
