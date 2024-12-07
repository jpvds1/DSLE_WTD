import { Database } from 'better-sqlite3';
import * as path from "path";
import * as fs from "fs";
import vscode from 'vscode';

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

export class myDatabaseManager {
    private db: Database.Database;

    constructor(private readonly context: vscode.ExtensionContext) {
        const dbPath = path.join(context.globalStorageUri.fsPath, "history.db");

        // Initialize SQLite database
        this.db = new Database(dbPath);

        // Create the history table if it doesn't exist
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                original_code TEXT NOT NULL,
                filters TEXT NOT NULL,
                selected BOOLEAN NOT NULL,
                error BOOLEAN NOT NULL,
                refactored_code TEXT NOT NULL,
                accepted BOOLEAN NOT NULL
            );
        `);
    }

  // Inserts a new history record into the database.
  insertRecord(record: HistoryRecord): void {
    const stmt = this.db.prepare(`
      INSERT INTO history (original_code, filters, selected, error, refactored_code, accepted)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      record.originalCode,
      record.filters,
      record.selected,
      record.error,
      record.refactoredCode,
      record.accepted
    );
  }

  // Retrieves all records sorted by timestamp (descending).
  getAllRecords(): HistoryRecord[] {
    const stmt = this.db.prepare(`
      SELECT * FROM history ORDER BY timestamp DESC
    `);
    return stmt.all();
  }

  // Filters records by a specific filter and sorts them by timestamp.
  getRecordsByFilter(filter: string): HistoryRecord[] {
    const stmt = this.db.prepare(`
      SELECT * FROM history
      WHERE filters LIKE ?
      ORDER BY timestamp DESC
    `);
    return stmt.all(`%${filter}%`);
  }

  // Closes the database connection.
  close(): void {
    this.db.close();
  }
}