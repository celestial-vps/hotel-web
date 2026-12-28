import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, FilterTabs, Modal, QuantityStepper, TextField } from './index';

describe('Button', () => {
  it('loading menonaktifkan tombol dan menandai aria-busy', () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Simpan</Button>);
    const btn = screen.getByRole('button', { name: 'Simpan' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });

  it('default type="button" agar tidak submit form tanpa sengaja', () => {
    render(<Button>Batal</Button>);
    expect(screen.getByRole('button', { name: 'Batal' })).toHaveAttribute('type', 'button');
  });
});

describe('TextField', () => {
  it('label terhubung ke input dan error terhubung via aria-describedby', () => {
    render(<TextField label="Email" error="Email tidak valid" defaultValue="" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Email tidak valid');
  });
});

describe('FilterTabs', () => {
  function Harness() {
    const [value, setValue] = useState<'a' | 'b' | 'c'>('a');
    return (
      <FilterTabs
        label="Filter"
        value={value}
        onChange={setValue}
        options={[
          { value: 'a', label: 'A', count: 0 },
          { value: 'b', label: 'B', count: 3 },
          { value: 'c', label: 'C' },
        ]}
      />
    );
  }

  it('klik & panah kiri/kanan mengganti pilihan; hanya tab aktif yang tabbable', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const [a, b, c] = screen.getAllByRole('tab');
    expect(a).toHaveAttribute('aria-selected', 'true');
    expect(b).toHaveAttribute('tabindex', '-1');
    expect(b).toHaveTextContent('B3');

    await user.click(b as HTMLElement);
    expect(b).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(c).toHaveAttribute('aria-selected', 'true');
    expect(c).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(a).toHaveAttribute('aria-selected', 'true');
  });
});

describe('QuantityStepper', () => {
  it('menghormati batas min/max', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<QuantityStepper value={1} onChange={onChange} max={2} />);
    expect(screen.getByRole('button', { name: 'Kurangi' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Tambah' }));
    expect(onChange).toHaveBeenLastCalledWith(2);
    rerender(<QuantityStepper value={2} onChange={onChange} max={2} />);
    expect(screen.getByRole('button', { name: 'Tambah' })).toBeDisabled();
  });

  it('removable: di nilai minimum, tombol kurang menjadi hapus', async () => {
    const onChange = vi.fn();
    render(<QuantityStepper value={1} onChange={onChange} removable />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Hapus' }));
    expect(onChange).toHaveBeenCalledWith(0);
  });
});

describe('Modal', () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Buka</button>
        <Modal open={open} title="Dialog Uji" onClose={() => setOpen(false)}>
          <input aria-label="Isian" />
          <button type="button">Terakhir</button>
        </Modal>
      </>
    );
  }

  it('fokus masuk, Tab terkunci di dalam, Escape menutup & fokus kembali ke pemicu', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Buka' });
    await user.click(trigger);

    expect(screen.getByRole('dialog', { name: 'Dialog Uji' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tutup' })).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText('Isian')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Terakhir' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Tutup' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Terakhir' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
