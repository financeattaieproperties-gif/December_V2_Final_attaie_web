export interface ProjectImportReview {
  name: string;
  source: string;
  units: {id:string; typeId:string; levels:number[]; rooms:string; net:number; total:number; inferred:boolean; sourcePage:number}[];
  layoutCount:number;
  levelCount:number;
  duplexCount:number;
  inferredCount:number;
  assets:string[];
  audits:{floor:number; reported:number; sum:number; difference:number; sourcePage:number}[];
  plans:{name:string; milestones:{label:string; percent:number}[]; sourcePage:number}[];
  assumptions:string[];
  publication:'blocked';
}
export function reviewProjectImport(input:unknown):ProjectImportReview;
