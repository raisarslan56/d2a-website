export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const UPLOAD_ACCEPT = '.html,.htm,.pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx,.pptx,.pbix,.zip';
export function assetUrl(id:string,download=false){return '/api/portfolio-assets/'+id+(download?'?download=1':'');}
export function fileSize(size:number){return size<1024*1024?(size/1024).toFixed(0)+' KB':(size/1024/1024).toFixed(1)+' MB';}
