from app_new import app
import routes  # noqa: F401

# Force deployment refresh - Authentication fix deployed 2025-07-30

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
