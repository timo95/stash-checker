import {entryLink, typeToString} from "../utils";
import {Target, Type} from "../dataTypes";

export interface StashQuery {
    endpoint: string;
    baseUrl: string;
    types: Type[];
}

/**
 * Queries per entry and endpoint.
 */
export class StashQueryClass implements StashQuery {
    endpoint: string;
    baseUrl: string;
    types: Type[];

    constructor(query: StashQuery) {
        this.endpoint = query.endpoint;
        this.baseUrl = query.baseUrl;
        this.types = query.types;
    }

    addTypes(types: Type[]): void {
        let typeSet = new Set(this.types)
        types.forEach(type => typeSet.add(type));
        this.types = Array.from(typeSet).sort()
    }

    compareTo(query: StashQueryClass): number {
        return this.endpoint.localeCompare(query.endpoint)
    }

    toHtml(target: Target, id: string, numQueries: number): string {
        let typesString = `(Matched: ${this.types.map(type => typeToString.get(type)).join(", ")})`
        return `${this.matchQualityHtml(numQueries)} ${this.endpoint} ${typesString}: ${entryLink(this.baseUrl, target, id)}`
    }

    private matchQualityHtml(numQueries: number): string {
        let color;
        switch (matchQuality(this.types, numQueries)) {
            case MatchQuality.High: color = "rgb(0,100,0)"; break;
            case MatchQuality.Medium: color = "rgb(100,100,0)"; break;
            case MatchQuality.Low: color = "rgb(100,50,0)"; break;
        }
        return `<span class="matchQuality" style="background-color: ${color}"></span>`;
    }
}

export enum MatchQuality {
    Low,
    Medium,
    High,
}

// These identify an entry on their own. Titles and names may be shared by different entries.
const identifyingTypes = [Type.Url, Type.Code, Type.StashId]

/**
 * How well an entry matches, given the query types that found it and the number of query types run.
 * A match by an identifying type is high, a match by titles or names alone at most medium.
 */
export function matchQuality(types: Type[], numQueries: number): MatchQuality {
    if (types.some(type => identifyingTypes.includes(type))) {
        return MatchQuality.High
    }
    return types.length / numQueries > 0.5 ? MatchQuality.Medium : MatchQuality.Low
}
