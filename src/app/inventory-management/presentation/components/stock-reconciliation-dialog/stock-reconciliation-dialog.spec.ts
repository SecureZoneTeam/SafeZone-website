import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, of, throwError } from 'rxjs';

import { IamStore } from '../../../../iam/application/iam.store';
import { WarehouseStore } from '../../../../warehouse-management/application/warehouse.store';
import { InventoryStore } from '../../../application/inventory.store';
import { StockMovement } from '../../../domain/model/stock-movement.entity';
import { StockReconciliationDialog } from './stock-reconciliation-dialog';

describe('StockReconciliationDialog', () => {
  let fixture: ComponentFixture<StockReconciliationDialog>;
  let inventoryStore: jasmine.SpyObj<InventoryStore>;
  let dialogRef: jasmine.SpyObj<MatDialogRef<StockReconciliationDialog>>;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  const product = { id: 1, name: 'Cámara IP Hikvision 4MP', sku: { value: 'CAM-001' }, currentStock: 12 };

  beforeEach(async () => {
    inventoryStore = jasmine.createSpyObj<InventoryStore>('InventoryStore', ['loadProducts', 'reconcile'], {
      products: signal([product]).asReadonly() as never,
      loading: signal(false).asReadonly(),
      error: signal<string | null>(null).asReadonly()
    });
    dialogRef = jasmine.createSpyObj('MatDialogRef', ['close']);
    snackBar = jasmine.createSpyObj('MatSnackBar', ['open']);

    await TestBed.configureTestingModule({
      imports: [StockReconciliationDialog, TranslateModule.forRoot()],
      providers: [
        provideZonelessChangeDetection(),
        provideNoopAnimations(),
        { provide: MAT_DIALOG_DATA, useValue: { productId: 1, warehouseId: 2 } },
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: InventoryStore, useValue: inventoryStore },
        {
          provide: WarehouseStore,
          useValue: {
            warehouses: signal([{ id: 2, name: 'Almacén Central Ate' }]).asReadonly(),
            loading: signal(false).asReadonly(),
            loadWarehouses: () => undefined
          }
        },
        {
          provide: IamStore,
          useValue: { hasPermission: () => true, resolveCurrentUserContext: () => of({ username: 'fperez' }) }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StockReconciliationDialog);
    await fixture.whenStable();
  });

  const confirmButton = () =>
    fixture.nativeElement.querySelector('.reconciliation-confirm') as HTMLButtonElement;
  const cancelButton = () =>
    fixture.nativeElement.querySelector('.reconciliation-cancel') as HTMLButtonElement;

  async function fill(counted: number, justification: string): Promise<void> {
    const host = fixture.nativeElement as HTMLElement;
    const counter = host.querySelector('input[type="number"]') as HTMLInputElement;
    counter.value = String(counted);
    counter.dispatchEvent(new Event('input'));
    const textarea = host.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = justification;
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows Cancel and Confirm, with Confirm disabled while the justification is missing', () => {
    expect(cancelButton()).toBeTruthy();
    expect(confirmButton()).toBeTruthy();
    expect(confirmButton().disabled).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Almacén Central Ate');
  });

  it('enables Confirm once the form is valid and shows the difference', async () => {
    await fill(11, 'Conteo físico tras alerta en la bóveda');

    expect(confirmButton().disabled).toBeFalse();
    expect(fixture.nativeElement.querySelector('.reconciliation-difference strong').textContent.trim()).toBe('-1');
  });

  it('draws Confirm visibly on the dark dialog, both disabled and enabled', async () => {
    // Regression: with the light Material theme a disabled flat button was 12% black on #111e32 (invisible).
    expect(getComputedStyle(confirmButton()).backgroundColor).toBe('rgba(59, 130, 246, 0.22)');
    expect(getComputedStyle(confirmButton()).color).toBe('rgba(226, 232, 240, 0.6)');

    await fill(11, 'Conteo físico tras alerta en la bóveda');

    expect(getComputedStyle(confirmButton()).backgroundColor).toBe('rgb(59, 130, 246)');
    expect(getComputedStyle(confirmButton()).color).toBe('rgb(255, 255, 255)');
  });

  it('sends a single reconciliation while the request is in flight and closes on success', async () => {
    const response = new Subject<never>();
    inventoryStore.reconcile.and.returnValue(response.asObservable());
    await fill(11, 'Conteo físico tras alerta en la bóveda');

    confirmButton().click();
    confirmButton().click();
    await fixture.whenStable();

    expect(inventoryStore.reconcile).toHaveBeenCalledOnceWith(1, 2, 11, 'Conteo físico tras alerta en la bóveda');
    expect(confirmButton().disabled).toBeTrue();

    response.complete();
    await fixture.whenStable();
    expect(confirmButton().disabled).toBeFalse();
  });

  it('closes with a success message when the backend accepts it', async () => {
    inventoryStore.reconcile.and.returnValue(of({ id: 99 } as unknown as StockMovement));
    await fill(11, 'Conteo físico tras alerta en la bóveda');

    confirmButton().click();

    expect(dialogRef.close).toHaveBeenCalledWith(true);
    expect(snackBar.open).toHaveBeenCalledWith('inventory.reconciliation.success', undefined, jasmine.any(Object));
  });

  it('keeps the dialog open and explains a backend error', async () => {
    inventoryStore.reconcile.and.returnValue(throwError(() => new Error('NodeSecure API returned status 403.')));
    await fill(11, 'Conteo físico tras alerta en la bóveda');

    confirmButton().click();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(snackBar.open).toHaveBeenCalledWith('inventory.errors.unauthorized', undefined, jasmine.any(Object));
  });

  it('cancel closes the dialog without reconciling', () => {
    cancelButton().click();

    expect(dialogRef.close).toHaveBeenCalledWith();
    expect(inventoryStore.reconcile).not.toHaveBeenCalled();
  });
});
