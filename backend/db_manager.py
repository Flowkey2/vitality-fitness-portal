import os
import json
import sqlite3
from dotenv import load_dotenv
import pymongo
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

# Load environment variables
load_dotenv()

class DatabaseManager:
    def __init__(self):
        self.db_type = None  # 'mongodb' or 'sqlite'
        self.mongo_client = None
        self.mongo_db = None
        self.sqlite_conn = None
        self.sqlite_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'db_fallback.sqlite3')
        
        self.connect()

    def connect(self):
        mongo_uri = os.getenv('MONGO_URI')
        if mongo_uri:
            try:
                # Try connecting to MongoDB
                # Set serverSelectionTimeoutMS to 2000 so it fails quickly if server is offline
                self.mongo_client = pymongo.MongoClient(mongo_uri, serverSelectionTimeoutMS=2000)
                # The ping command is cheap and checks if the client can talk to the server
                self.mongo_client.admin.command('ping')
                self.mongo_db = self.mongo_client.get_database('fitness_db')
                self.db_type = 'mongodb'
                print("Connected successfully to MongoDB.")
                return
            except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as e:
                print(f"MongoDB connection failed: {e}. Falling back to SQLite.")
        else:
            print("MONGO_URI not found in environment. Falling back to SQLite.")
        
        # SQLite Fallback
        self.db_type = 'sqlite'
        self.init_sqlite()

    def init_sqlite(self):
        try:
            self.sqlite_conn = sqlite3.connect(self.sqlite_file, check_same_thread=False)
            cursor = self.sqlite_conn.cursor()
            # Create a generic table for collections
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS document_store (
                    collection_name TEXT,
                    doc_id TEXT,
                    data TEXT,
                    PRIMARY KEY (collection_name, doc_id)
                )
            """)
            self.sqlite_conn.commit()
            print(f"Connected successfully to SQLite fallback database at {self.sqlite_file}.")
        except Exception as e:
            print(f"Failed to initialize SQLite fallback: {e}")

    def save_data(self, collection_name, doc_id, data_dict):
        if self.db_type == 'mongodb':
            try:
                collection = self.mongo_db[collection_name]
                collection.update_one({'_id': doc_id}, {'$set': data_dict}, upsert=True)
                return True
            except Exception as e:
                print(f"MongoDB save_data error: {e}")
                return False
        else:
            try:
                conn = sqlite3.connect(self.sqlite_file, check_same_thread=False)
                cursor = conn.cursor()
                data_str = json.dumps(data_dict)
                cursor.execute("SELECT 1 FROM document_store WHERE collection_name = ? AND doc_id = ?", (collection_name, doc_id))
                if cursor.fetchone():
                    cursor.execute("UPDATE document_store SET data = ? WHERE collection_name = ? AND doc_id = ?", (data_str, collection_name, doc_id))
                else:
                    cursor.execute("INSERT INTO document_store (collection_name, doc_id, data) VALUES (?, ?, ?)", (collection_name, doc_id, data_str))
                conn.commit()
                conn.close()
                return True
            except Exception as e:
                print(f"SQLite save_data error: {e}")
                return False

    def get_data(self, collection_name, doc_id):
        if self.db_type == 'mongodb':
            try:
                collection = self.mongo_db[collection_name]
                doc = collection.find_one({'_id': doc_id})
                if doc:
                    return doc
                return None
            except Exception as e:
                print(f"MongoDB get_data error: {e}")
                return None
        else:
            try:
                conn = sqlite3.connect(self.sqlite_file, check_same_thread=False)
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT data FROM document_store WHERE collection_name = ? AND doc_id = ?
                """, (collection_name, doc_id))
                row = cursor.fetchone()
                conn.close()
                if row:
                    data = json.loads(row[0])
                    # Add _id to match mongo structure
                    data['_id'] = doc_id
                    return data
                return None
            except Exception as e:
                print(f"SQLite get_data error: {e}")
                return None

    def list_data(self, collection_name):
        if self.db_type == 'mongodb':
            try:
                collection = self.mongo_db[collection_name]
                docs = list(collection.find({}))
                return docs
            except Exception as e:
                print(f"MongoDB list_data error: {e}")
                return []
        else:
            try:
                conn = sqlite3.connect(self.sqlite_file, check_same_thread=False)
                cursor = conn.cursor()
                cursor.execute("""
                    SELECT doc_id, data FROM document_store WHERE collection_name = ?
                """, (collection_name,))
                rows = cursor.fetchall()
                conn.close()
                results = []
                for row in rows:
                    data = json.loads(row[1])
                    data['_id'] = row[0]
                    results.append(data)
                return results
            except Exception as e:
                print(f"SQLite list_data error: {e}")
                return []

    def delete_data(self, collection_name, doc_id):
        if self.db_type == 'mongodb':
            try:
                collection = self.mongo_db[collection_name]
                result = collection.delete_one({'_id': doc_id})
                return result.deleted_count > 0
            except Exception as e:
                print(f"MongoDB delete_data error: {e}")
                return False
        else:
            try:
                conn = sqlite3.connect(self.sqlite_file, check_same_thread=False)
                cursor = conn.cursor()
                cursor.execute("""
                    DELETE FROM document_store WHERE collection_name = ? AND doc_id = ?
                """, (collection_name, doc_id))
                conn.commit()
                deleted = cursor.rowcount > 0
                conn.close()
                return deleted
            except Exception as e:
                print(f"SQLite delete_data error: {e}")
                return False

# Export instance
db_manager = DatabaseManager()
