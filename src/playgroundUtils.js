export function starterCode(language) {
  return ({
    bash: '#!/usr/bin/env bash\necho "Hello, world!"\n',
    c: '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, world!\\n");\n    return 0;\n}\n',
    cpp: '#include <iostream>\n\nint main() {\n    std::cout << "Hello, world!" << std::endl;\n    return 0;\n}\n',
    js: 'console.log("Hello, world!");\n',
    php: '<?php\necho "Hello, world!" . PHP_EOL;\n',
    python: 'print("Hello, world!")\n',
    sqlite: "SELECT 'Hello, world!' AS message;" + "\n"
  })[language] || "";
}

export function isAllowedFilename(fileName, patterns) {
  if (!fileName || fileName.startsWith('/') || fileName.includes('\\') || fileName.split('/').some((part) => !part || part === '.' || part === '..')) return false;
  const parts = fileName.split('/');
  return patterns.some((pattern) => {
    const allowed = pattern.split('/');
    if (allowed.length !== parts.length) return false;
    return allowed.every((segment, index) => {
      const wildcard = segment.indexOf('*');
      if (wildcard === -1) return segment === parts[index];
      const prefix = segment.slice(0, wildcard);
      const suffix = segment.slice(wildcard + 1);
      return parts[index].startsWith(prefix) && parts[index].endsWith(suffix) && parts[index].length > prefix.length + suffix.length;
    });
  });
}
