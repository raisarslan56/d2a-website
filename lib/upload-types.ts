export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const MAX_FILES_PER_PROJECT = 30;
/** Any file type can be uploaded. HTML, PDF and images preview in the browser; everything else is offered as a download. */
export const UPLOAD_ACCEPT = '';
export function assetUrl(id:string,download=false){return '/api/portfolio-assets/'+id+(download?'?download=1':'');}
export function fileSize(size:number){return size<1024*1024?(size/1024).toFixed(0)+' KB':(size/1024/1024).toFixed(1)+' MB';}
