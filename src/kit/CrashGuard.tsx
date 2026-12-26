import { Component, type ReactNode } from "react";

interface Props {
  /** Changes when the visitor goes somewhere else or edits the search. The page is tried again then. */
  place: string;
  onStartOver: () => void;
  children: ReactNode;
}

/** An error on a page takes away that page, never the whole site: the header, the footer and the phone number stay. */
export class CrashGuard extends Component<Props, { broken: boolean; place: string }> {
  state = { broken: false, place: this.props.place };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  static getDerivedStateFromProps(props: Props, state: { broken: boolean; place: string }) {
    return props.place === state.place ? null : { broken: false, place: props.place };
  }

  startOver = () => {
    this.props.onStartOver();
    this.setState({ broken: false });
  };

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="kit-crash" role="alert">
        <p>This page stopped working.</p>
        <button type="button" className="kit-button" onClick={this.startOver}>
          Start this page over
        </button>
      </div>
    );
  }
}
