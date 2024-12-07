import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import * as path from "path";
import * as fs from "fs";
import * as vscode from "vscode";

// Interface for a history record
interface HistoryRecord {
  id?: number;
  timestamp?: string;
  originalCode: string;
  filters: string;
  selected: boolean;
  error: boolean;
  refactoredCode: string;
  accepted: boolean;
}

// Database manager class
export class myDatabaseManager {
  private db!: Database<sqlite3.Database>;
  private dbPath: string;

  constructor(context: vscode.ExtensionContext) {
    this.dbPath = path.join(context.globalStorageUri.fsPath, "history", "history.db");
  }

  // Initialize the database and create the table
  public async initialize(): Promise<void> {
    const dbDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    this.db = await open({
      filename: this.dbPath,
      driver: sqlite3.Database
    });

    await this.createTable();

    vscode.window.showInformationMessage("Database initialized.");
  }

  // Create the history table
  private async createTable(): Promise<void> {
    const query = `
      CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        original_code TEXT NOT NULL,
        filters TEXT NOT NULL,
        selected BOOLEAN NOT NULL,
        error BOOLEAN NOT NULL,
        refactored_code TEXT NOT NULL,
        accepted BOOLEAN NOT NULL
      )
    `;

    await this.db.exec(query);
  }

  // Insert a record into the history table
  public async insertRecord(record: HistoryRecord): Promise<void> {
    const query = `
      INSERT INTO history (original_code, filters, selected, error, refactored_code, accepted)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    await this.db.run(
      query,
      record.originalCode,
      record.filters,
      record.selected,
      record.error,
      record.refactoredCode,
      record.accepted
    );
  }

  // Get all records from the history table
  public async getAllRecords(): Promise<HistoryRecord[]> {
    const query = `SELECT * FROM history ORDER BY timestamp DESC`;
    return await this.db.all<HistoryRecord[]>(query);
  }

  // Get a record by ID
  public async close(): Promise<void> {
    await this.db.close();
  }
}
