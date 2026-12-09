import { ChangeDetectionStrategy, Component, HostListener, computed, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      aria-label="Table pagination"
      class="p-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-3"
      style="border-color: var(--border-subtle) !important;"
    >
      <div class="d-flex flex-wrap align-items-center gap-2">
        <button
          type="button"
          class="page-circle-btn"
          title="First Page"
          aria-label="First Page"
          [disabled]="currentPage() <= 1 || loading()"
          (click)="emitPage(1)"
        >
          <i class="bi bi-chevron-double-left"></i>
        </button>
        <button
          type="button"
          class="page-circle-btn"
          title="Previous Page"
          aria-label="Previous Page"
          [disabled]="currentPage() <= 1 || loading()"
          (click)="emitPage(currentPage() - 1)"
        >
          <i class="bi bi-chevron-left"></i>
        </button>

        @for (token of visiblePages(); track $index) {
          @if (token === '...') {
            <span class="px-1 small" style="color: var(--text-muted);">&hellip;</span>
          } @else {
            <button
              type="button"
              class="page-circle-btn"
              [class.active]="token === currentPage()"
              [attr.aria-current]="token === currentPage() ? 'page' : null"
              [disabled]="loading()"
              (click)="emitPage(token)"
            >
              {{ token }}
            </button>
          }
        }

        <button
          type="button"
          class="page-circle-btn"
          title="Next Page"
          aria-label="Next Page"
          [disabled]="currentPage() >= safeTotalPages() || loading()"
          (click)="emitPage(currentPage() + 1)"
        >
          <i class="bi bi-chevron-right"></i>
        </button>
        <button
          type="button"
          class="page-circle-btn"
          title="Last Page"
          aria-label="Last Page"
          [disabled]="currentPage() >= safeTotalPages() || loading()"
          (click)="emitPage(safeTotalPages())"
        >
          <i class="bi bi-chevron-double-right"></i>
        </button>

        <span class="small ms-2 d-none d-sm-inline" style="color: var(--text-secondary);">
          @if (totalCount() === 0) {
            No records
          } @else {
            Showing <strong class="text-white">{{ rangeStart() }}&ndash;{{ rangeEnd() }}</strong> of
            <strong class="text-white">{{ totalCount() }}</strong>
            <span class="ms-1" style="color: var(--text-muted);">(Page {{ currentPage() }} / {{ safeTotalPages() }})</span>
          }
        </span>
      </div>

      <!-- Page Size Dropdown -->
      <div class="action-dropdown-wrapper" (click)="$event.stopPropagation()">
        <button
          type="button"
          class="btn btn-primary btn-sm px-3 py-2 d-inline-flex align-items-center gap-2"
          (click)="menuOpen.set(!menuOpen())"
        >
          <span>Page Size: {{ pageSize() }}</span>
          <i class="bi" [class.bi-chevron-down]="!menuOpen()" [class.bi-chevron-up]="menuOpen()" style="font-size: 0.72rem;"></i>
        </button>

        @if (menuOpen()) {
          <div class="action-dropdown-menu drop-up" style="min-width: 135px;">
            @for (size of pageSizes(); track size) {
              <button
                type="button"
                class="action-menu-item justify-content-between"
                (click)="selectPageSize(size)"
              >
                <span>{{ size }} rows</span>
                @if (pageSize() === size) {
                  <i class="bi bi-check2 text-primary"></i>
                }
              </button>
            }
          </div>
        }
      </div>
    </nav>
  `
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly totalCount = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly loading = input<boolean>(false);
  readonly pageSizes = input<number[]>([5, 10, 25, 50]);

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  readonly menuOpen = signal(false);

  readonly safeTotalPages = computed(() => Math.max(1, this.totalPages()));
  readonly currentPage = computed(() => Math.min(Math.max(1, this.page()), this.safeTotalPages()));

  readonly rangeStart = computed(() =>
    this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1
  );

  readonly rangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.totalCount())
  );

  readonly visiblePages = computed<(number | '...')[]>(() => {
    const total = this.safeTotalPages();
    const current = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: (number | '...')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    if (start > 2) pages.push('...');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < total - 1) pages.push('...');

    pages.push(total);
    return pages;
  });

  @HostListener('document:click')
  closeMenu(): void {
    this.menuOpen.set(false);
  }

  emitPage(target: number): void {
    const clamped = Math.min(Math.max(1, target), this.safeTotalPages());
    if (clamped !== this.currentPage()) {
      this.pageChange.emit(clamped);
    }
  }

  selectPageSize(size: number): void {
    this.menuOpen.set(false);
    if (size !== this.pageSize()) {
      this.pageSizeChange.emit(size);
    }
  }
}
