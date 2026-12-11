export type CodeLanguage = 'cpp' | 'python' | 'java' | 'csharp'

export type CodeExample = {
  id: CodeLanguage
  label: string
  file: string
  runEncrypt: string
  runDecrypt: string
  code: string
}

export const codeExamples: CodeExample[] = [
  {
    id: 'cpp',
    label: 'C++',
    file: 'encryptor.cpp',
    runEncrypt: './encryptor encrypt "Hello" "strong-password"',
    runDecrypt: './encryptor decrypt "<encrypted-package>" "strong-password"',
    code: `// encryptor.cpp — C++17 + OpenSSL
// Build: g++ encryptor.cpp -o encryptor -lcrypto
// Run: ./encryptor encrypt "Hello" "strong-password"
//      ./encryptor decrypt "<package>" "strong-password"

#include <openssl/evp.h>
#include <openssl/rand.h>
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

using Bytes = std::vector<unsigned char>;
constexpr int ITERATIONS = 250000;
constexpr int KEY_BYTES = 32;
constexpr int SALT_BYTES = 16;
constexpr int IV_BYTES = 12;
constexpr int TAG_BYTES = 16;

std::string b64url(const Bytes& data) {
    std::string out(4 * ((data.size() + 2) / 3), '\\0');
    int size = EVP_EncodeBlock(
        reinterpret_cast<unsigned char*>(out.data()),
        data.data(), static_cast<int>(data.size())
    );
    out.resize(size);
    std::replace(out.begin(), out.end(), '+', '-');
    std::replace(out.begin(), out.end(), '/', '_');
    while (!out.empty() && out.back() == '=') out.pop_back();
    return out;
}

Bytes unb64url(std::string value) {
    std::replace(value.begin(), value.end(), '-', '+');
    std::replace(value.begin(), value.end(), '_', '/');
    while (value.size() % 4) value += '=';
    Bytes out(3 * value.size() / 4);
    int size = EVP_DecodeBlock(
        out.data(),
        reinterpret_cast<const unsigned char*>(value.data()),
        static_cast<int>(value.size())
    );
    if (size < 0) throw std::runtime_error("Invalid Base64");
    while (!value.empty() && value.back() == '=') {
        value.pop_back();
        --size;
    }
    out.resize(size);
    return out;
}

Bytes randomBytes(int size) {
    Bytes out(size);
    if (RAND_bytes(out.data(), size) != 1)
        throw std::runtime_error("Random generation failed");
    return out;
}

Bytes deriveKey(const std::string& password, const Bytes& salt) {
    Bytes key(KEY_BYTES);
    if (PKCS5_PBKDF2_HMAC(
        password.c_str(), static_cast<int>(password.size()),
        salt.data(), static_cast<int>(salt.size()),
        ITERATIONS, EVP_sha256(), KEY_BYTES, key.data()
    ) != 1) throw std::runtime_error("Key derivation failed");
    return key;
}

std::string encrypt(const std::string& message,
                    const std::string& password) {
    Bytes salt = randomBytes(SALT_BYTES);
    Bytes iv = randomBytes(IV_BYTES);
    Bytes key = deriveKey(password, salt);
    Bytes ciphertext(message.size() + 16);
    Bytes tag(TAG_BYTES);
    int length = 0, total = 0;
    EVP_CIPHER_CTX* ctx = EVP_CIPHER_CTX_new();
    if (!ctx) throw std::runtime_error("Cipher creation failed");

    bool ok =
        EVP_EncryptInit_ex(ctx, EVP_aes_256_gcm(), nullptr,
                           nullptr, nullptr) == 1 &&
        EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_SET_IVLEN,
                            IV_BYTES, nullptr) == 1 &&
        EVP_EncryptInit_ex(ctx, nullptr, nullptr,
                           key.data(), iv.data()) == 1 &&
        EVP_EncryptUpdate(
            ctx, ciphertext.data(), &length,
            reinterpret_cast<const unsigned char*>(message.data()),
            static_cast<int>(message.size())
        ) == 1;
    total = length;
    ok = ok && EVP_EncryptFinal_ex(
        ctx, ciphertext.data() + total, &length
    ) == 1;
    total += length;
    ok = ok && EVP_CIPHER_CTX_ctrl(
        ctx, EVP_CTRL_GCM_GET_TAG, TAG_BYTES, tag.data()
    ) == 1;
    EVP_CIPHER_CTX_free(ctx);
    if (!ok) throw std::runtime_error("Encryption failed");

    ciphertext.resize(total);
    ciphertext.insert(ciphertext.end(), tag.begin(), tag.end());
    return b64url(salt) + "." + b64url(iv) + "." + b64url(ciphertext);
}

std::string decrypt(const std::string& packageText,
                    const std::string& password) {
    size_t first = packageText.find('.');
    size_t second = packageText.find('.', first + 1);
    if (first == std::string::npos || second == std::string::npos)
        throw std::runtime_error("Invalid encrypted package");

    Bytes salt = unb64url(packageText.substr(0, first));
    Bytes iv = unb64url(
        packageText.substr(first + 1, second - first - 1)
    );
    Bytes data = unb64url(packageText.substr(second + 1));
    if (data.size() < TAG_BYTES)
        throw std::runtime_error("Invalid encrypted package");

    Bytes tag(data.end() - TAG_BYTES, data.end());
    data.resize(data.size() - TAG_BYTES);
    Bytes key = deriveKey(password, salt);
    Bytes plain(data.size() + 16);
    int length = 0, total = 0;
    EVP_CIPHER_CTX* ctx = EVP_CIPHER_CTX_new();

    bool ok =
        ctx &&
        EVP_DecryptInit_ex(ctx, EVP_aes_256_gcm(), nullptr,
                           nullptr, nullptr) == 1 &&
        EVP_CIPHER_CTX_ctrl(ctx, EVP_CTRL_GCM_SET_IVLEN,
                            IV_BYTES, nullptr) == 1 &&
        EVP_DecryptInit_ex(ctx, nullptr, nullptr,
                           key.data(), iv.data()) == 1 &&
        EVP_DecryptUpdate(ctx, plain.data(), &length,
                           data.data(), data.size()) == 1;
    total = length;
    ok = ok && EVP_CIPHER_CTX_ctrl(
        ctx, EVP_CTRL_GCM_SET_TAG, TAG_BYTES, tag.data()
    ) == 1;
    ok = ok && EVP_DecryptFinal_ex(
        ctx, plain.data() + total, &length
    ) == 1;
    total += length;
    EVP_CIPHER_CTX_free(ctx);
    if (!ok) throw std::runtime_error("Wrong password or changed data");
    return std::string(plain.begin(), plain.begin() + total);
}

int main(int argc, char* argv[]) {
    if (argc != 4 ||
        (std::string(argv[1]) != "encrypt" &&
         std::string(argv[1]) != "decrypt")) {
        std::cerr << "Usage: ./encryptor <encrypt|decrypt> "
                     "\\"<text>\\" \\"<password>\\"\\n";
        return 1;
    }
    try {
        std::cout << (std::string(argv[1]) == "encrypt"
            ? encrypt(argv[2], argv[3])
            : decrypt(argv[2], argv[3])) << '\\n';
    } catch (const std::exception& error) {
        std::cerr << "Operation failed: " << error.what() << '\\n';
        return 1;
    }
}`,
  },
  {
    id: 'python',
    label: 'Python',
    file: 'encryptor.py',
    runEncrypt: 'python encryptor.py encrypt "Hello" "strong-password"',
    runDecrypt: 'python encryptor.py decrypt "<encrypted-package>" "strong-password"',
    code: `# encryptor.py — Python 3.9+
# Install: pip install cryptography
# Usage:
# python encryptor.py encrypt "Hello" "strong-password"
# python encryptor.py decrypt "<package>" "strong-password"

import argparse
import base64
import os

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITERATIONS = 250_000
KEY_BYTES = 32
SALT_BYTES = 16
IV_BYTES = 12


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def unb64url(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(value + padding)


def derive_key(password: str, salt: bytes) -> bytes:
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=KEY_BYTES,
        salt=salt,
        iterations=ITERATIONS,
    )
    return kdf.derive(password.encode("utf-8"))


def encrypt(message: str, password: str) -> str:
    salt = os.urandom(SALT_BYTES)
    iv = os.urandom(IV_BYTES)
    key = derive_key(password, salt)
    # AESGCM.encrypt returns ciphertext followed by the 16-byte auth tag.
    data = AESGCM(key).encrypt(iv, message.encode("utf-8"), None)
    return ".".join((b64url(salt), b64url(iv), b64url(data)))


def decrypt(package_text: str, password: str) -> str:
    try:
        salt_text, iv_text, data_text = package_text.split(".")
        salt = unb64url(salt_text)
        iv = unb64url(iv_text)
        data = unb64url(data_text)
    except ValueError as error:
        raise ValueError("Invalid encrypted package") from error

    key = derive_key(password, salt)
    plain = AESGCM(key).decrypt(iv, data, None)
    return plain.decode("utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="AES-256-GCM encryptor")
    parser.add_argument("mode", choices=("encrypt", "decrypt"))
    parser.add_argument("value", help="Text or encrypted package")
    parser.add_argument("password")
    args = parser.parse_args()

    result = (
        encrypt(args.value, args.password)
        if args.mode == "encrypt"
        else decrypt(args.value, args.password)
    )
    print(result)


if __name__ == "__main__":
    main()`,
  },
  {
    id: 'java',
    label: 'Java',
    file: 'Encryptor.java',
    runEncrypt: 'java Encryptor.java encrypt "Hello" "strong-password"',
    runDecrypt: 'java Encryptor.java decrypt "<encrypted-package>" "strong-password"',
    code: `// Encryptor.java — Java 17+
// Usage:
// java Encryptor.java encrypt "Hello" "strong-password"
// java Encryptor.java decrypt "<package>" "strong-password"

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

public final class Encryptor {
    private static final int ITERATIONS = 250_000;
    private static final int KEY_BITS = 256;
    private static final int TAG_BITS = 128;
    private static final int SALT_BYTES = 16;
    private static final int IV_BYTES = 12;
    private static final SecureRandom RANDOM = new SecureRandom();

    private static String b64url(byte[] data) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(data);
    }

    private static byte[] unb64url(String value) {
        return Base64.getUrlDecoder().decode(value);
    }

    private static SecretKey deriveKey(String password, byte[] salt)
            throws Exception {
        PBEKeySpec spec = new PBEKeySpec(
            password.toCharArray(), salt, ITERATIONS, KEY_BITS
        );
        byte[] key = SecretKeyFactory
            .getInstance("PBKDF2WithHmacSHA256")
            .generateSecret(spec)
            .getEncoded();
        spec.clearPassword();
        return new SecretKeySpec(key, "AES");
    }

    public static String encrypt(String message, String password)
            throws Exception {
        byte[] salt = new byte[SALT_BYTES];
        byte[] iv = new byte[IV_BYTES];
        RANDOM.nextBytes(salt);
        RANDOM.nextBytes(iv);

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(
            Cipher.ENCRYPT_MODE,
            deriveKey(password, salt),
            new GCMParameterSpec(TAG_BITS, iv)
        );
        // Java returns ciphertext followed by the authentication tag.
        byte[] data = cipher.doFinal(
            message.getBytes(StandardCharsets.UTF_8)
        );
        return b64url(salt) + "." + b64url(iv) + "." + b64url(data);
    }

    public static String decrypt(String packageText, String password)
            throws Exception {
        String[] parts = packageText.split("\\\\.");
        if (parts.length != 3) {
            throw new IllegalArgumentException("Invalid encrypted package");
        }

        byte[] salt = unb64url(parts[0]);
        byte[] iv = unb64url(parts[1]);
        byte[] data = unb64url(parts[2]);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(
            Cipher.DECRYPT_MODE,
            deriveKey(password, salt),
            new GCMParameterSpec(TAG_BITS, iv)
        );
        return new String(
            cipher.doFinal(data),
            StandardCharsets.UTF_8
        );
    }

    public static void main(String[] args) {
        if (args.length != 3 ||
                (!args[0].equals("encrypt") && !args[0].equals("decrypt"))) {
            System.err.println(
                "Usage: java Encryptor.java <encrypt|decrypt> " +
                "\\"<text>\\" \\"<password>\\""
            );
            System.exit(1);
        }

        try {
            System.out.println(
                args[0].equals("encrypt")
                    ? encrypt(args[1], args[2])
                    : decrypt(args[1], args[2])
            );
        } catch (Exception error) {
            System.err.println("Operation failed: " + error.getMessage());
            System.exit(1);
        }
    }
}`,
  },
  {
    id: 'csharp',
    label: 'C#',
    file: 'Program.cs',
    runEncrypt: 'dotnet run -- encrypt "Hello" "strong-password"',
    runDecrypt: 'dotnet run -- decrypt "<encrypted-package>" "strong-password"',
    code: `// Program.cs — .NET 8+
// Create project: dotnet new console -n AesTool
// Replace Program.cs with this file, then run:
// dotnet run -- encrypt "Hello" "strong-password"
// dotnet run -- decrypt "<package>" "strong-password"

using System.Security.Cryptography;
using System.Text;

const int Iterations = 250_000;
const int KeyBytes = 32;
const int SaltBytes = 16;
const int IvBytes = 12;
const int TagBytes = 16;

static string B64Url(byte[] data) =>
    Convert.ToBase64String(data)
        .TrimEnd('=')
        .Replace('+', '-')
        .Replace('/', '_');

static byte[] UnB64Url(string value)
{
    string padded = value.Replace('-', '+').Replace('_', '/');
    padded += new string('=', (4 - padded.Length % 4) % 4);
    return Convert.FromBase64String(padded);
}

static byte[] DeriveKey(string password, byte[] salt) =>
    Rfc2898DeriveBytes.Pbkdf2(
        password,
        salt,
        Iterations,
        HashAlgorithmName.SHA256,
        KeyBytes
    );

static string Encrypt(string message, string password)
{
    byte[] salt = RandomNumberGenerator.GetBytes(SaltBytes);
    byte[] iv = RandomNumberGenerator.GetBytes(IvBytes);
    byte[] plain = Encoding.UTF8.GetBytes(message);
    byte[] ciphertext = new byte[plain.Length];
    byte[] tag = new byte[TagBytes];
    byte[] key = DeriveKey(password, salt);

    using (var aes = new AesGcm(key, TagBytes))
    {
        aes.Encrypt(iv, plain, ciphertext, tag);
    }

    byte[] data = new byte[ciphertext.Length + tag.Length];
    Buffer.BlockCopy(ciphertext, 0, data, 0, ciphertext.Length);
    Buffer.BlockCopy(tag, 0, data, ciphertext.Length, tag.Length);
    return string.Join(".", B64Url(salt), B64Url(iv), B64Url(data));
}

static string Decrypt(string packageText, string password)
{
    string[] parts = packageText.Split('.');
    if (parts.Length != 3)
        throw new ArgumentException("Invalid encrypted package");

    byte[] salt = UnB64Url(parts[0]);
    byte[] iv = UnB64Url(parts[1]);
    byte[] data = UnB64Url(parts[2]);
    byte[] ciphertext = data[..^TagBytes];
    byte[] tag = data[^TagBytes..];
    byte[] plain = new byte[ciphertext.Length];
    byte[] key = DeriveKey(password, salt);

    using (var aes = new AesGcm(key, TagBytes))
    {
        aes.Decrypt(iv, ciphertext, tag, plain);
    }
    return Encoding.UTF8.GetString(plain);
}

if (args.Length != 3 ||
    (args[0] != "encrypt" && args[0] != "decrypt"))
{
    Console.Error.WriteLine(
        "Usage: dotnet run -- <encrypt|decrypt> \\"<text>\\" \\"<password>\\""
    );
    return 1;
}

try
{
    Console.WriteLine(
        args[0] == "encrypt"
            ? Encrypt(args[1], args[2])
            : Decrypt(args[1], args[2])
    );
    return 0;
}
catch (Exception error)
{
    Console.Error.WriteLine($"Operation failed: {error.Message}");
    return 1;
}`,
  },
]
