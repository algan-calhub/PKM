import requests
import sys
import json
from datetime import datetime

class NotionCloneAPITester:
    def __init__(self, base_url="https://pageblocks.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                if response.text:
                    try:
                        error_data = response.json()
                        details += f", Error: {error_data.get('detail', response.text)}"
                    except:
                        details += f", Response: {response.text[:200]}"

            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {}
            return None

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return None

    def test_auth_flow(self):
        """Test complete authentication flow"""
        print("\n🔐 Testing Authentication...")
        
        # Test user registration
        test_username = f"testuser_{datetime.now().strftime('%H%M%S')}"
        test_password = "TestPass123!"
        test_email = f"{test_username}@test.com"
        
        register_data = {
            "username": test_username,
            "password": test_password,
            "email": test_email
        }
        
        response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=register_data
        )
        
        if response and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            
            # Test login with same credentials
            login_data = {
                "username": test_username,
                "password": test_password
            }
            
            login_response = self.run_test(
                "User Login",
                "POST",
                "auth/login",
                200,
                data=login_data
            )
            
            # Test get current user
            self.run_test(
                "Get Current User",
                "GET",
                "auth/me",
                200
            )
            
            return True
        
        return False

    def test_pages_crud(self):
        """Test pages CRUD operations"""
        print("\n📄 Testing Pages CRUD...")
        
        # Create page
        page_data = {
            "title": "Test Page",
            "icon": "📝",
            "cover": None,
            "parent_id": None,
            "is_database": False
        }
        
        page_response = self.run_test(
            "Create Page",
            "POST",
            "pages",
            200,
            data=page_data
        )
        
        if not page_response:
            return None
            
        page_id = page_response['id']
        
        # Get all pages
        self.run_test(
            "Get All Pages",
            "GET",
            "pages",
            200
        )
        
        # Get specific page
        self.run_test(
            "Get Specific Page",
            "GET",
            f"pages/{page_id}",
            200
        )
        
        # Update page
        update_data = {
            "title": "Updated Test Page",
            "icon": "✏️"
        }
        
        self.run_test(
            "Update Page",
            "PATCH",
            f"pages/{page_id}",
            200,
            data=update_data
        )
        
        return page_id

    def test_blocks_crud(self, page_id):
        """Test blocks CRUD operations"""
        print("\n🧱 Testing Blocks CRUD...")
        
        if not page_id:
            self.log_test("Blocks CRUD", False, "No page_id provided")
            return None
        
        # Test different block types
        block_types = [
            {"type": "text", "content": {"text": "This is a text block"}},
            {"type": "heading1", "content": {"text": "Heading 1"}},
            {"type": "heading2", "content": {"text": "Heading 2"}},
            {"type": "todo", "content": {"text": "Todo item", "checked": False}},
            {"type": "bullet", "content": {"text": "Bullet point"}},
            {"type": "quote", "content": {"text": "This is a quote"}},
            {"type": "code", "content": {"text": "console.log('Hello World');"}}
        ]
        
        created_blocks = []
        
        for block_data in block_types:
            block_create_data = {
                "type": block_data["type"],
                "content": block_data["content"],
                "page_id": page_id
            }
            
            block_response = self.run_test(
                f"Create {block_data['type']} Block",
                "POST",
                "blocks",
                200,
                data=block_create_data
            )
            
            if block_response:
                created_blocks.append(block_response['id'])
        
        # Get page blocks
        self.run_test(
            "Get Page Blocks",
            "GET",
            f"pages/{page_id}/blocks",
            200
        )
        
        # Update a block if we have any
        if created_blocks:
            block_id = created_blocks[0]
            
            # Get specific block
            self.run_test(
                "Get Specific Block",
                "GET",
                f"blocks/{block_id}",
                200
            )
            
            # Update block
            update_data = {
                "content": {"text": "Updated block content"}
            }
            
            self.run_test(
                "Update Block",
                "PATCH",
                f"blocks/{block_id}",
                200,
                data=update_data
            )
        
        return created_blocks

    def test_databases_crud(self):
        """Test databases CRUD operations"""
        print("\n🗄️ Testing Databases CRUD...")
        
        # Create database
        db_data = {
            "title": "Test Database",
            "icon": "📊",
            "cover": None,
            "parent_id": None
        }
        
        db_response = self.run_test(
            "Create Database",
            "POST",
            "databases",
            200,
            data=db_data
        )
        
        if not db_response:
            return None
            
        db_id = db_response['id']
        
        # Get all databases
        self.run_test(
            "Get All Databases",
            "GET",
            "databases",
            200
        )
        
        # Get specific database
        self.run_test(
            "Get Specific Database",
            "GET",
            f"databases/{db_id}",
            200
        )
        
        # Update database
        update_data = {
            "title": "Updated Test Database"
        }
        
        self.run_test(
            "Update Database",
            "PATCH",
            f"databases/{db_id}",
            200,
            data=update_data
        )
        
        return db_id

    def test_database_pages(self, db_id):
        """Test database pages operations"""
        print("\n📊 Testing Database Pages...")
        
        if not db_id:
            self.log_test("Database Pages", False, "No database_id provided")
            return []
        
        # Create database page
        page_data = {
            "title": "Database Row 1",
            "database_id": db_id,
            "properties": {
                "Name": "Test Item",
                "Status": "Not Started"
            }
        }
        
        page_response = self.run_test(
            "Create Database Page",
            "POST",
            "pages",
            200,
            data=page_data
        )
        
        created_pages = []
        if page_response:
            created_pages.append(page_response['id'])
        
        # Create another database page
        page_data2 = {
            "title": "Database Row 2",
            "database_id": db_id,
            "properties": {
                "Name": "Test Item 2",
                "Status": "In Progress"
            }
        }
        
        page_response2 = self.run_test(
            "Create Second Database Page",
            "POST",
            "pages",
            200,
            data=page_data2
        )
        
        if page_response2:
            created_pages.append(page_response2['id'])
        
        # Get database pages
        self.run_test(
            "Get Database Pages",
            "GET",
            f"databases/{db_id}/pages",
            200
        )
        
        # Update database page properties
        if created_pages:
            update_data = {
                "properties": {
                    "Name": "Updated Test Item",
                    "Status": "Done"
                }
            }
            
            self.run_test(
                "Update Database Page Properties",
                "PATCH",
                f"pages/{created_pages[0]}",
                200,
                data=update_data
            )
        
        return created_pages

    def test_cleanup(self, page_id, db_id, block_ids, db_page_ids):
        """Test delete operations"""
        print("\n🗑️ Testing Cleanup Operations...")
        
        # Delete blocks
        for block_id in block_ids or []:
            self.run_test(
                f"Delete Block {block_id[:8]}",
                "DELETE",
                f"blocks/{block_id}",
                200
            )
        
        # Delete database pages
        for page_id_db in db_page_ids or []:
            self.run_test(
                f"Delete Database Page {page_id_db[:8]}",
                "DELETE",
                f"pages/{page_id_db}",
                200
            )
        
        # Delete database
        if db_id:
            self.run_test(
                "Delete Database",
                "DELETE",
                f"databases/{db_id}",
                200
            )
        
        # Delete page
        if page_id:
            self.run_test(
                "Delete Page",
                "DELETE",
                f"pages/{page_id}",
                200
            )

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Notion Clone API Tests...")
        print(f"Base URL: {self.base_url}")
        
        # Test authentication
        if not self.test_auth_flow():
            print("❌ Authentication failed, stopping tests")
            return False
        
        # Test pages
        page_id = self.test_pages_crud()
        
        # Test blocks
        block_ids = self.test_blocks_crud(page_id)
        
        # Test databases
        db_id = self.test_databases_crud()
        
        # Test database pages
        db_page_ids = self.test_database_pages(db_id)
        
        # Test cleanup
        self.test_cleanup(page_id, db_id, block_ids, db_page_ids)
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

    def test_delete_operations(self):
        """Test DELETE operations for pages, folders, and projects"""
        print("\n🗑️ Testing DELETE Operations...")
        
        # Login with specific credentials
        login_data = {
            "username": "testuser",
            "password": "testpass123"
        }
        
        login_response = self.run_test(
            "Login with testuser",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if not login_response or 'access_token' not in login_response:
            self.log_test("DELETE Operations Setup", False, "Failed to login with testuser/testpass123")
            return False
        
        self.token = login_response['access_token']
        self.user_id = login_response['user']['id']
        
        # Test 1: Create and delete a page
        print("\n📄 Testing Page DELETE...")
        page_data = {"title": "Test Delete Page"}
        
        page_response = self.run_test(
            "Create test page for deletion",
            "POST",
            "pages",
            200,
            data=page_data
        )
        
        if page_response and 'id' in page_response:
            page_id = page_response['id']
            
            # Verify page exists
            self.run_test(
                "Verify page exists before deletion",
                "GET",
                f"pages/{page_id}",
                200
            )
            
            # Delete the page
            delete_response = self.run_test(
                "Delete page",
                "DELETE",
                f"pages/{page_id}",
                200
            )
            
            # Verify page is deleted (should return 404)
            self.run_test(
                "Verify page deleted (should be 404)",
                "GET",
                f"pages/{page_id}",
                404
            )
        
        # Test 2: Create and delete a folder
        print("\n📁 Testing Folder DELETE...")
        folder_response = self.run_test(
            "Create test folder for deletion",
            "POST",
            "folders?name=Test Delete Folder",
            200
        )
        
        if folder_response and 'id' in folder_response:
            folder_id = folder_response['id']
            
            # Delete the folder
            delete_response = self.run_test(
                "Delete folder",
                "DELETE",
                f"folders/{folder_id}",
                200
            )
            
            # Verify folder is deleted by checking folders list
            folders_response = self.run_test(
                "Get folders after deletion",
                "GET",
                "folders",
                200
            )
            
            if folders_response:
                folder_exists = any(f.get('id') == folder_id for f in folders_response)
                self.log_test(
                    "Verify folder deleted from list",
                    not folder_exists,
                    f"Folder still exists: {folder_exists}"
                )
        
        # Test 3: Create and delete a project
        print("\n📋 Testing Project DELETE...")
        project_response = self.run_test(
            "Create test project for deletion",
            "POST",
            "projects?name=Test Delete Project",
            200
        )
        
        if project_response and 'id' in project_response:
            project_id = project_response['id']
            
            # Delete the project
            delete_response = self.run_test(
                "Delete project",
                "DELETE",
                f"projects/{project_id}",
                200
            )
            
            # Verify project is deleted by checking projects list
            projects_response = self.run_test(
                "Get projects after deletion",
                "GET",
                "projects",
                200
            )
            
            if projects_response:
                project_exists = any(p.get('id') == project_id for p in projects_response)
                self.log_test(
                    "Verify project deleted from list",
                    not project_exists,
                    f"Project still exists: {project_exists}"
                )
        
        return True

def main():
    tester = NotionCloneAPITester()
    
    # Run the specific DELETE operations test
    print("🎯 Running DELETE Operations Test...")
    tester.test_delete_operations()
    
    # Print summary
    print(f"\n📊 Test Summary:")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            'timestamp': datetime.now().isoformat(),
            'total_tests': tester.tests_run,
            'passed_tests': tester.tests_passed,
            'success_rate': (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())