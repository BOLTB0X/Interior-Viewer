import GUI from "lil-gui";

export class EnvironmentPanel {
  private gui: GUI | null = null;
  private isVisible = false;
  private autoBake = false;
  private readonly container: HTMLElement;
  private readonly onBake: () => void;

  constructor(container: HTMLElement, onBake: () => void) {
    this.container = container;
    this.onBake = onBake;
  } // constructor

  public Open(): void {
    this.isVisible = true;
    this.Render();
  } // Open

  public Close(): void {
    this.isVisible = false;
    this.gui?.destroy();
    this.gui = null;
    this.container.classList.remove("is-visible");
  } // Close

  public IsAutoBakeEnabled(): boolean {
    return this.autoBake;
  } // IsAutoBakeEnabled

  public SetAutoBake(enabled: boolean): void {
    this.autoBake = enabled;
    if (this.isVisible) this.Render();
  } // SetAutoBake

  public Render(): void {
    this.gui?.destroy();
    this.gui = null;
    if (!this.isVisible) {
      this.container.classList.remove("is-visible");
      return;
    }

    this.gui = new GUI({
      container: this.container,
      title: "Environment Map",
    });
    this.gui.domElement.classList.add("scene-inspector-gui");
    this.container.classList.add("is-visible");
    this.addCloseButton();

    this.gui
      .add({ autoBake: this.autoBake }, "autoBake")
      .name("Auto Bake")
      .onChange((value: boolean) => {
        this.autoBake = value;
        this.Render();
      });

    const bake = this.gui
      .add({ bake: () => this.onBake() }, "bake")
      .name("Bake");
    if (this.autoBake) bake.disable();
  } // Render

  private addCloseButton(): void {
    this.container.querySelector(".inspector-close")?.remove();
    const close = document.createElement("button");
    close.type = "button";
    close.className = "inspector-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Close Environment Map");
    close.addEventListener("click", () => this.Close());
    this.container.appendChild(close);
  } // addCloseButton
}
