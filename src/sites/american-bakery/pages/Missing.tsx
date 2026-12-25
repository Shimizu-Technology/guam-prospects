import { useMemo } from "react";
import { Link } from "react-router";
import { loafCamera } from "../art/camera";
import { loafScene } from "../art/loafScene";
import { Still } from "../art/Still";

export function MissingPage() {
  const { view, camera } = useMemo(() => {
    const made = loafScene(4);
    return { view: made, camera: (aspect: number) => loafCamera(4, made.centers, aspect) };
  }, []);
  return (
    <section className="ab-missing">
      <div className="ab-wrap">
        <h1>This page isn’t here</h1>
        <p>
          The bread is, though. <Link to="/american-bakery/bread">See the full list</Link> or <Link to="/american-bakery">go back to the start</Link>.
        </p>
      </div>
      <Still className="ab-missing-art" scene={view.scene} camera={camera} label="Drawing of a heap of bread crumbs on a wooden board." />
    </section>
  );
}
