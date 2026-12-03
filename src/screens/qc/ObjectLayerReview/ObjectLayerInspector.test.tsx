// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createSampleBuilding, sampleDoorId, sampleFurnitureId, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';

import { ObjectLayerInspector } from './ObjectLayerInspector';
import { ObjectLayerInspectorFooter } from './ObjectLayerInspectorFooter';
import { levelOfGraph, objectsOf, toObjectInspector } from './objectLayerReviewGateway';

afterEach(cleanup);

/** Thanh tra của món nội thất mẫu đầu tiên, đổi sang `kind` đã cho. */
const inspectorOf = (kind: 'washingMachine' | 'shower' | 'sanitaryFixture') => {
  const building = createSampleBuilding();
  const levelId = sampleLevelId(0);
  const id = sampleFurnitureId(0);

  building.furniture = building.furniture.map((item) => (item.id === id ? { ...item, levelId, kind } : item));

  const graph = normalizeSpatial(building);
  const object = objectsOf(graph, levelOfGraph(graph, levelId), []).find((candidate) => candidate.entityId === id)!;

  return toObjectInspector(object, null);
};

describe('ObjectLayerInspector ô "Đổi loại nội thất" (S-13)', () => {
  it('liệt kê "Máy giặt" và "Buồng tắm đứng"; chọn thì gọi đổi loại', () => {
    const onChangeFurnitureKind = vi.fn();
    const noop = () => undefined;

    render(
      <ObjectLayerInspector
        inspector={inspectorOf('washingMachine')}
        isViewerRole={false}
        onApprove={noop}
        onAttachToNearestWall={noop}
        onChangeFurnitureKind={onChangeFurnitureKind}
        onChangeSubtype={noop}
        onChangeSwing={noop}
        onDelete={noop}
        onDragPosition={noop}
        onSelectHostWall={noop}
      />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'Đổi loại nội thất' }));

    expect(screen.getByRole('option', { name: 'Máy giặt' })).toBeTruthy();
    fireEvent.click(screen.getByRole('option', { name: 'Buồng tắm đứng' }));
    /* Chọn một loại thật thì bỏ kiểu cũ (null), máy suy lại theo cỡ (D3). */
    expect(onChangeFurnitureKind).toHaveBeenCalledWith(expect.any(String), 'shower', null);
  });
});

describe('ObjectLayerInspectorFooter nút duyệt đứng yên (U12)', () => {
  it('chân ghim mang "Duyệt #…" + thùng rác; thân không còn nút duyệt', () => {
    const noop = () => undefined;
    const onApprove = vi.fn();
    const inspector = { ...inspectorOf('washingMachine'), reviewed: false, isSuggested: false };

    render(
      <>
        <ObjectLayerInspector
          inspector={inspector}
          isViewerRole={false}
          onApprove={noop}
          onAttachToNearestWall={noop}
          onChangeFurnitureKind={noop}
          onChangeSubtype={noop}
          onChangeSwing={noop}
          onDelete={noop}
          onDragPosition={noop}
          onSelectHostWall={noop}
        />
        <footer>
          <ObjectLayerInspectorFooter inspector={inspector} isViewerRole={false} onApprove={onApprove} onDelete={noop} scaleLock={null} />
        </footer>
      </>,
    );

    const approve = screen.getByRole('button', { name: /^Duyệt #/u });

    expect(approve.closest('footer')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Xoá (không phải đồ vật)' })).toBeTruthy();
    fireEvent.click(approve);
    expect(onApprove).toHaveBeenCalledWith(inspector.id);
  });
});

describe('ObjectLayerInspector Sofa + ô "Kiểu" (D3)', () => {
  const renderWith = (kind: 'washingMachine' | 'sanitaryFixture', onChangeFurnitureKind = vi.fn()) => {
    const noop = () => undefined;
    render(
      <ObjectLayerInspector
        inspector={inspectorOf(kind)}
        isViewerRole={false}
        onApprove={noop}
        onAttachToNearestWall={noop}
        onChangeFurnitureKind={onChangeFurnitureKind}
        onChangeSubtype={noop}
        onChangeSwing={noop}
        onDelete={noop}
        onDragPosition={noop}
        onSelectHostWall={noop}
      />,
    );
    return onChangeFurnitureKind;
  };

  it('Sofa trong ô loại lưu thành ghế + kiểu sofa', () => {
    const spy = renderWith('washingMachine');
    fireEvent.click(screen.getByRole('combobox', { name: 'Đổi loại nội thất' }));
    fireEvent.click(screen.getByRole('option', { name: 'Sofa' }));
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'chair', 'sofa');
  });

  it('ô "Kiểu" chỉ hiện ở loại có kiểu và ghi vào variant', () => {
    renderWith('washingMachine');
    expect(screen.queryByRole('combobox', { name: 'Đổi kiểu nội thất' })).toBeNull();
    cleanup();

    const spy = renderWith('sanitaryFixture');
    fireEvent.click(screen.getByRole('combobox', { name: 'Đổi kiểu nội thất' }));
    fireEvent.click(screen.getByRole('option', { name: 'Lavabo' }));
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'sanitaryFixture', 'basin');
  });
});

describe('ObjectLayerInspector rộng × cao của cửa (BUG-51)', () => {
  it('cửa có hai ô số sửa được; rời ô thì gửi kích thước mới, không có nút xoay', () => {
    const noop = () => undefined;
    const onResize = vi.fn();
    const graph = normalizeSpatial(createSampleBuilding());
    const object = objectsOf(graph, levelOfGraph(graph, sampleLevelId(0)), []).find(
      (candidate) => candidate.entityId === sampleDoorId(0),
    )!;
    const inspector = toObjectInspector(object, null);

    render(
      <ObjectLayerInspector
        inspector={inspector}
        isViewerRole={false}
        onApprove={noop}
        onAttachToNearestWall={noop}
        onChangeFurnitureKind={noop}
        onChangeSubtype={noop}
        onChangeSwing={noop}
        onDelete={noop}
        onDragPosition={noop}
        onResize={onResize}
        onSelectHostWall={noop}
      />,
    );

    const width = screen.getByRole('spinbutton', { name: 'Chiều rộng (mm)' });
    expect(screen.getByRole('spinbutton', { name: 'Chiều cao (mm)' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Xoay 90°' })).toBeNull();

    fireEvent.change(width, { target: { value: '750' } });
    fireEvent.blur(width);

    expect(onResize).toHaveBeenCalledWith(inspector.id, { widthMm: 750, depthMm: inspector.footprintMm?.depthMm });

    /* BUG-62: -1 không bị nuốt im lặng — báo ngay dưới ô, không gọi lệnh. */
    onResize.mockClear();
    fireEvent.change(width, { target: { value: '-1' } });
    fireEvent.blur(width);

    expect(onResize).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Chiều rộng (mm): Nhập một số lớn hơn 0.');
    expect(width.getAttribute('aria-invalid')).toBe('true');
  });
});
