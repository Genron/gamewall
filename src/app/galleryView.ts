const viewParam = 'ansicht';
const classicView = '2d';

export const classicGalleryPath = `/?${viewParam}=${classicView}`;

export function isClassicGallery(searchParams: URLSearchParams): boolean {
  return searchParams.get(viewParam) === classicView;
}
