export class NotificationsManager {
  constructor() {
    this.root = null;
  }

  _getRoot() {
    if (!this.root) this.root = document.getElementById('toast-root');
    return this.root;
  }

  show(message, type = 'ok', durationMs = 3400) {
    const root = this._getRoot();
    if (!root) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-8px)';
    root.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-8px)';
      setTimeout(() => toast.remove(), 280);
    }, durationMs);
  }
}

export const notifications = new NotificationsManager();
