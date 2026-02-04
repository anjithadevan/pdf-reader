#!/usr/bin/env python3
"""
API Testing Script - Tests all endpoints of the Document Knowledge Service
"""
import requests
import time
import json
from pathlib import Path

BASE_URL = "http://localhost:8000"
TEST_USERNAME = f"testuser_{int(time.time())}"
TEST_EMAIL = f"test_{int(time.time())}@example.com"
TEST_PASSWORD = "TestPassword123!"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

def print_success(message):
    print(f"{Colors.GREEN}✓{Colors.END} {message}")

def print_error(message):
    print(f"{Colors.RED}✗{Colors.END} {message}")

def print_info(message):
    print(f"{Colors.BLUE}ℹ{Colors.END} {message}")

def print_warning(message):
    print(f"{Colors.YELLOW}⚠{Colors.END} {message}")

def test_health_check():
    """Test health check endpoint"""
    print("\n" + "="*60)
    print("Testing: Health Check")
    print("="*60)
    
    try:
        response = requests.get(f"{BASE_URL}/health")
        if response.status_code == 200:
            print_success("Health check passed")
            return True
        else:
            print_error(f"Health check failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Health check error: {e}")
        return False

def test_register():
    """Test user registration"""
    print("\n" + "="*60)
    print("Testing: User Registration")
    print("="*60)
    
    data = {
        "username": TEST_USERNAME,
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/register", json=data)
        if response.status_code == 201:
            print_success(f"User registered: {TEST_USERNAME}")
            print_info(f"Response: {json.dumps(response.json(), indent=2)}")
            return True
        else:
            print_error(f"Registration failed: {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
    except Exception as e:
        print_error(f"Registration error: {e}")
        return False

def test_login():
    """Test user login and get token"""
    print("\n" + "="*60)
    print("Testing: User Login")
    print("="*60)
    
    data = {
        "username": TEST_USERNAME,
        "password": TEST_PASSWORD
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            data=data,
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        
        if response.status_code == 200:
            token_data = response.json()
            token = token_data.get("access_token")
            print_success(f"Login successful")
            print_info(f"Token: {token[:50]}...")
            return token
        else:
            print_error(f"Login failed: {response.status_code}")
            print_error(f"Response: {response.text}")
            return None
    except Exception as e:
        print_error(f"Login error: {e}")
        return None

def test_get_current_user(token):
    """Test getting current user info"""
    print("\n" + "="*60)
    print("Testing: Get Current User")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.get(f"{BASE_URL}/auth/me", headers=headers)
        if response.status_code == 200:
            user_data = response.json()
            print_success(f"Retrieved user info")
            print_info(f"Username: {user_data['username']}")
            print_info(f"Email: {user_data['email']}")
            return True
        else:
            print_error(f"Get user failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Get user error: {e}")
        return False

def test_upload_document(token):
    """Test document upload"""
    print("\n" + "="*60)
    print("Testing: Document Upload")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {token}"}
    
    # Use sample document if it exists, otherwise create content
    sample_file = Path("sample_document.txt")
    if sample_file.exists():
        with open(sample_file, "rb") as f:
            files = {"file": ("sample_document.txt", f, "text/plain")}
            try:
                response = requests.post(
                    f"{BASE_URL}/documents/upload",
                    headers=headers,
                    files=files
                )
                
                if response.status_code == 201:
                    doc_data = response.json()
                    print_success(f"Document uploaded: {doc_data['filename']}")
                    print_info(f"Document ID: {doc_data['id']}")
                    print_info(f"Status: {doc_data['status']}")
                    print_info(f"File size: {doc_data['file_size']} bytes")
                    return doc_data['id']
                else:
                    print_error(f"Upload failed: {response.status_code}")
                    print_error(f"Response: {response.text}")
                    return None
            except Exception as e:
                print_error(f"Upload error: {e}")
                return None
    else:
        print_warning("sample_document.txt not found, creating test content")
        content = "This is a test document.\n" * 100
        files = {"file": ("test.txt", content.encode(), "text/plain")}
        
        try:
            response = requests.post(
                f"{BASE_URL}/documents/upload",
                headers=headers,
                files=files
            )
            
            if response.status_code == 201:
                doc_data = response.json()
                print_success(f"Document uploaded: test.txt")
                print_info(f"Document ID: {doc_data['id']}")
                return doc_data['id']
            else:
                print_error(f"Upload failed: {response.status_code}")
                return None
        except Exception as e:
            print_error(f"Upload error: {e}")
            return None

def test_list_documents(token):
    """Test listing documents"""
    print("\n" + "="*60)
    print("Testing: List Documents")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.get(f"{BASE_URL}/documents/", headers=headers)
        if response.status_code == 200:
            data = response.json()
            print_success(f"Retrieved {data['total']} document(s)")
            for doc in data['documents']:
                print_info(f"  - {doc['filename']} (ID: {doc['id']}, Status: {doc['status']})")
            return True
        else:
            print_error(f"List failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"List error: {e}")
        return False

def test_get_document(token, document_id):
    """Test getting document details"""
    print("\n" + "="*60)
    print("Testing: Get Document Details")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {token}"}
    
    # Wait a bit for processing
    print_info("Waiting for document processing (10 seconds)...")
    time.sleep(10)
    
    try:
        response = requests.get(
            f"{BASE_URL}/documents/{document_id}",
            headers=headers
        )
        
        if response.status_code == 200:
            doc_data = response.json()
            print_success(f"Retrieved document details")
            print_info(f"Filename: {doc_data['filename']}")
            print_info(f"Status: {doc_data['status']}")
            print_info(f"Chunk count: {doc_data['chunk_count']}")
            if doc_data.get('error_message'):
                print_warning(f"Error: {doc_data['error_message']}")
            return True
        else:
            print_error(f"Get document failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Get document error: {e}")
        return False

def test_get_document_with_chunks(token, document_id):
    """Test getting document with chunks"""
    print("\n" + "="*60)
    print("Testing: Get Document with Chunks")
    print("="*60)
    
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.get(
            f"{BASE_URL}/documents/{document_id}/details",
            headers=headers
        )
        
        if response.status_code == 200:
            doc_data = response.json()
            print_success(f"Retrieved document with chunks")
            print_info(f"Total chunks: {len(doc_data['chunks'])}")
            if doc_data['chunks']:
                first_chunk = doc_data['chunks'][0]
                print_info(f"First chunk preview: {first_chunk['content'][:100]}...")
            return True
        else:
            print_error(f"Get document with chunks failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Get document with chunks error: {e}")
        return False

def main():
    """Run all tests"""
    print("""
    ╔════════════════════════════════════════════════════════════╗
    ║     Document Knowledge Service - API Test Suite           ║
    ╚════════════════════════════════════════════════════════════╝
    """)
    
    results = {
        "passed": 0,
        "failed": 0
    }
    
    # Test health check
    if test_health_check():
        results["passed"] += 1
    else:
        results["failed"] += 1
        print_error("Service is not running. Please start it with 'docker-compose up -d'")
        return
    
    # Test registration
    if test_register():
        results["passed"] += 1
    else:
        results["failed"] += 1
        return
    
    # Test login
    token = test_login()
    if token:
        results["passed"] += 1
    else:
        results["failed"] += 1
        return
    
    # Test get current user
    if test_get_current_user(token):
        results["passed"] += 1
    else:
        results["failed"] += 1
    
    # Test upload
    document_id = test_upload_document(token)
    if document_id:
        results["passed"] += 1
    else:
        results["failed"] += 1
    
    # Test list documents
    if test_list_documents(token):
        results["passed"] += 1
    else:
        results["failed"] += 1
    
    # Test get document
    if document_id:
        if test_get_document(token, document_id):
            results["passed"] += 1
        else:
            results["failed"] += 1
        
        # Test get document with chunks
        if test_get_document_with_chunks(token, document_id):
            results["passed"] += 1
        else:
            results["failed"] += 1
    
    # Print summary
    print("\n" + "="*60)
    print("Test Summary")
    print("="*60)
    print(f"Passed: {Colors.GREEN}{results['passed']}{Colors.END}")
    print(f"Failed: {Colors.RED}{results['failed']}{Colors.END}")
    print(f"Total:  {results['passed'] + results['failed']}")
    
    if results["failed"] == 0:
        print(f"\n{Colors.GREEN}🎉 All tests passed!{Colors.END}")
    else:
        print(f"\n{Colors.YELLOW}⚠ Some tests failed.{Colors.END}")

if __name__ == "__main__":
    main()
