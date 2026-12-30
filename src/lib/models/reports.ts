import type { ObjectId } from "mongodb";

// https://www.mongodb.com/resources/products/compatibilities/using-typescript-with-mongodb-tutorial
export default class Report {
    constructor(public provider: string, public repo_owner: string,  public repo_name: string, public scan_date: Date, public finished: boolean, public _id?: string) {}
}