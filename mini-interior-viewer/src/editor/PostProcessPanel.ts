import GUI from "lil-gui";
import {
  PostProcessManager,
  type BloomSettings,
  type PostProcessSettings,
} from "../effects/PostProcessManager";

export class PostProcessPanel {
  private readonly container: HTMLElement;
  private readonly manager: PostProcessManager;
  private readonly defaultBlooms: BloomSettings;
  private gui: GUI | null = null;
  private state: PostProcessSettings;
  private isVisible = false;

  constructor(container: HTMLElement, manager: PostProcessManager) {
    this.container = container;
    this.manager = manager;
    this.state = manager.GetSettings();
    this.defaultBlooms = { ...this.state.blooms };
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

  public Refresh(): void {
    this.state = this.manager.GetSettings();
    if (!this.isVisible) return;

    if (!this.gui) {
      this.Render();
      return;
    }

    for (const controller of this.gui.controllersRecursive()) {
      controller.updateDisplay();
    }
  } // Refresh

  public Render(): void {
    this.gui?.destroy();
    this.gui = null;

    if (!this.isVisible) {
      this.container.classList.remove("is-visible");
      return;
    }

    this.state = this.manager.GetSettings();
    this.gui = new GUI({ container: this.container, title: "Post Process" });
    this.gui.domElement.classList.add("scene-inspector-gui");
    this.container.classList.add("is-visible");
    this.addCloseButton();

    const bloomFolder = this.gui.addFolder("Bloom");

    bloomFolder
      .add(this.state.blooms, "threshold", 0, 3, 0.01)
      .name("Threshold")
      .onChange((value: number) => {
        this.manager.ApplySettings({ blooms: { threshold: value } });
      });

    bloomFolder
      .add(this.state.blooms, "strength", 0, 2, 0.01)
      .name("Strength")
      .onChange((value: number) => {
        this.manager.ApplySettings({ blooms: { strength: value } });
      });

    bloomFolder
      .add(this.state.blooms, "radius", 0, 1.5, 0.01)
      .name("Radius")
      .onChange((value: number) => {
        this.manager.ApplySettings({ blooms: { radius: value } });
      });

    bloomFolder
      .add(this.state.blooms, "exposure", 0.2, 2.5, 0.01)
      .name("Exposure")
      .onChange((value: number) => {
        this.manager.ApplySettings({ blooms: { exposure: value } });
      });

    this.gui
      .add(
        {
          reset: () => {
            this.manager.ApplySettings({ blooms: { ...this.defaultBlooms } });
            this.Refresh();
          },
        },
        "reset",
      )
      .name("Reset");
  } // Render

  private addCloseButton(): void {
    this.container.querySelector(".inspector-close")?.remove();
    const close = document.createElement("button");
    close.type = "button";
    close.className = "inspector-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Close Post Process");
    close.addEventListener("click", () => this.Close());
    this.container.appendChild(close);
  } // addCloseButton

  public Dispose(): void {
    this.Close();
  } // Dispose
} // PostProcessPanel
