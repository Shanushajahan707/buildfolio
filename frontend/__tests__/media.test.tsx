import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ProjectGalleryItem } from '../types/project';
import {
  MEDIA_MAX_BYTES,
  buildOptimizedMediaUrl,
  validateMediaFile,
} from '../lib/media';
import { MediaGalleryEditor } from '../components/admin/editor/media-gallery-editor';
import { ToastProvider } from '../components/admin/toast';
import { deleteMediaAsset, getUploadSignature } from '../lib/admin/client';
import { uploadImageToCloudinary } from '../lib/media';

jest.mock('../lib/admin/client', () => {
  const actual = jest.requireActual('../lib/admin/client');
  return {
    ...actual,
    getUploadSignature: jest.fn(),
    deleteMediaAsset: jest.fn(),
  };
});

jest.mock('../lib/media', () => {
  const actual = jest.requireActual('../lib/media');
  return {
    ...actual,
    uploadImageToCloudinary: jest.fn(),
  };
});

const deleteMediaAssetMock = deleteMediaAsset as jest.MockedFunction<
  typeof deleteMediaAsset
>;
const getUploadSignatureMock = getUploadSignature as jest.MockedFunction<
  typeof getUploadSignature
>;
const uploadMock = uploadImageToCloudinary as jest.MockedFunction<
  typeof uploadImageToCloudinary
>;

function fileOf(name: string, type: string, size: number): File {
  const file = new File([new Uint8Array(Math.min(size, 16))], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('validateMediaFile', () => {
  it('accepts supported image types within the size limit', () => {
    expect(validateMediaFile(fileOf('photo.png', 'image/png', 1024))).toBeNull();
    expect(validateMediaFile(fileOf('photo.avif', 'image/avif', 1024))).toBeNull();
    expect(validateMediaFile(fileOf('photo.JPG', 'image/jpeg', MEDIA_MAX_BYTES))).toBeNull();
  });

  it('rejects unsupported types', () => {
    expect(validateMediaFile(fileOf('doc.pdf', 'application/pdf', 1024))).toMatch(
      /Unsupported file type/,
    );
    expect(validateMediaFile(fileOf('script.svg', 'image/svg+xml', 1024))).toMatch(
      /Unsupported file type/,
    );
  });

  it('rejects files over 5 MB and empty files', () => {
    expect(
      validateMediaFile(fileOf('big.png', 'image/png', MEDIA_MAX_BYTES + 1)),
    ).toMatch(/larger than 5 MB/);
    expect(validateMediaFile(fileOf('empty.png', 'image/png', 0))).toMatch(/empty/);
  });
});

describe('buildOptimizedMediaUrl', () => {
  it('injects auto format/quality and width transformations', () => {
    expect(
      buildOptimizedMediaUrl(
        'https://res.cloudinary.com/demo/image/upload/pu/demo/abc.png',
      ),
    ).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1600/pu/demo/abc.png',
    );
  });

  it('leaves non-Cloudinary URLs untouched', () => {
    expect(buildOptimizedMediaUrl('https://example.com/a.png')).toBe(
      'https://example.com/a.png',
    );
  });
});

function renderEditor(
  images: ProjectGalleryItem[],
  onChange = jest.fn(),
  projectSlug?: string,
) {
  render(
    <ToastProvider>
      <MediaGalleryEditor
        value={images}
        onChange={onChange}
        projectSlug={projectSlug}
      />
    </ToastProvider>,
  );
  return onChange;
}

describe('MediaGalleryEditor', () => {
  beforeEach(() => {
    deleteMediaAssetMock.mockReset();
    deleteMediaAssetMock.mockResolvedValue(undefined);
    getUploadSignatureMock.mockReset();
    uploadMock.mockReset();
    window.confirm = jest.fn(() => true);
    URL.createObjectURL = jest.fn(() => 'blob:preview');
    URL.revokeObjectURL = jest.fn();
  });

  it('renders an empty state and an upload dropzone', () => {
    renderEditor([]);
    expect(screen.getByText(/No images yet/)).toBeInTheDocument();
    expect(screen.getByLabelText('Choose images to upload')).toBeInTheDocument();
  });

  it('reorders images with the move buttons', () => {
    const images: ProjectGalleryItem[] = [
      { url: 'https://example.com/a.png', alt: 'A' },
      { url: 'https://example.com/b.png', alt: 'B' },
    ];
    const onChange = renderEditor(images);

    fireEvent.click(screen.getAllByLabelText('Move image down')[0]);
    expect(onChange).toHaveBeenCalledWith([images[1], images[0]]);
  });

  it('removes external URL items without calling the delete API', () => {
    const images: ProjectGalleryItem[] = [
      { url: 'https://example.com/a.png', alt: 'A' },
    ];
    const onChange = renderEditor(images);

    fireEvent.click(screen.getByLabelText('Remove image'));
    expect(onChange).toHaveBeenCalledWith([]);
    expect(deleteMediaAssetMock).not.toHaveBeenCalled();
  });

  it('deletes uploaded assets through the admin API after confirmation', async () => {
    const images: ProjectGalleryItem[] = [
      {
        url: 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1600/pu/demo/abc.png',
        alt: 'A',
        publicId: 'pu/demo/abc',
      },
    ];
    const onChange = renderEditor(images, jest.fn(), 'demo');

    fireEvent.click(screen.getByLabelText('Remove image'));

    await waitFor(() => {
      expect(deleteMediaAssetMock).toHaveBeenCalledWith('pu/demo/abc', 'demo');
    });
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('keeps the item when the user cancels deletion', () => {
    window.confirm = jest.fn(() => false);
    const images: ProjectGalleryItem[] = [
      { url: 'https://example.com/a.png', alt: 'A', publicId: 'pu/demo/abc' },
    ];
    const onChange = renderEditor(images);

    fireEvent.click(screen.getByLabelText('Remove image'));

    expect(deleteMediaAssetMock).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows the public ID instead of a URL input for uploaded assets', () => {
    renderEditor([
      {
        url: 'https://res.cloudinary.com/demo/image/upload/x.png',
        alt: '',
        publicId: 'pu/demo/abc',
      },
    ]);
    expect(screen.getByText('pu/demo/abc')).toBeInTheDocument();
    expect(screen.queryByLabelText('Image 1 url')).not.toBeInTheDocument();
  });

  it('stages picked files locally without calling the upload API', () => {
    const { container } = render(
      <ToastProvider>
        <MediaGalleryEditor value={[]} onChange={jest.fn()} />
      </ToastProvider>,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [fileOf('photo.png', 'image/png', 1024)] },
    });

    expect(screen.getByText('photo.png')).toBeInTheDocument();
    expect(screen.getByText(/nothing is sent to Cloudinary/)).toBeInTheDocument();
    expect(getUploadSignatureMock).not.toHaveBeenCalled();
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it('uploads a staged file only after clicking the upload button', async () => {
    getUploadSignatureMock.mockResolvedValue({
      apiKey: 'key',
      cloudName: 'cloud',
      signature: 'sig',
      timestamp: 1,
      folder: 'pu',
      publicId: 'pu/id',
      allowedFormats: 'png',
    });
    uploadMock.mockResolvedValue({
      secureUrl: 'https://res.cloudinary.com/cloud/image/upload/pu/id.png',
      publicId: 'pu/id',
    });
    const onChange = jest.fn();
    const { container } = render(
      <ToastProvider>
        <MediaGalleryEditor value={[]} onChange={onChange} projectSlug="demo" />
      </ToastProvider>,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [fileOf('photo.png', 'image/png', 1024)] },
    });
    fireEvent.click(screen.getByText('Upload to Cloudinary'));

    await waitFor(() => {
      expect(uploadMock).toHaveBeenCalled();
    });
    expect(getUploadSignatureMock).toHaveBeenCalledWith('demo');
    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([
        expect.objectContaining({ publicId: 'pu/id' }),
      ]);
    });
  });

  it('discards a staged file without uploading', () => {
    const { container } = render(
      <ToastProvider>
        <MediaGalleryEditor value={[]} onChange={jest.fn()} />
      </ToastProvider>,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, {
      target: { files: [fileOf('photo.png', 'image/png', 1024)] },
    });
    fireEvent.click(screen.getByLabelText('Discard image'));

    expect(screen.queryByText('photo.png')).not.toBeInTheDocument();
    expect(getUploadSignatureMock).not.toHaveBeenCalled();
    expect(uploadMock).not.toHaveBeenCalled();
  });
});
