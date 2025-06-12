// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing...');
    
    // Global variables
    let speedMultiplier = 1;
    let isPaused = false;
    let isDarkMode = true;
    let isTransitioning = false;
    let planetSpeeds = {};

    // Check if Three.js is loaded
    if (typeof THREE === 'undefined') {
        console.error('Three.js is not loaded!');
        alert('Error: Three.js library failed to load. Please check your internet connection and refresh the page.');
        return;
    }

    try {
        // Check if canvas container exists
        const container = document.getElementById('canvas-container');
        if (!container) {
            throw new Error('Canvas container not found!');
        }

        // Basic scene setup
        console.log('Setting up scene...');
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x000000); // Set black background

        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
        camera.position.set(0, 50, 100); // Moved camera further back
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(renderer.domElement);

        // Add lights
        console.log('Adding lights...');
        const ambientLight = new THREE.AmbientLight(0x404040, 2); // Increased ambient light intensity
        scene.add(ambientLight);

        const sunLight = new THREE.PointLight(0xffffff, 3, 1000); // Increased light intensity
        sunLight.position.set(0, 0, 0);
        scene.add(sunLight);

        // Add a spotlight to better illuminate Saturn
        const spotLight = new THREE.SpotLight(0xffffff, 2);
        spotLight.position.set(50, 50, 50);
        spotLight.angle = Math.PI / 4;
        spotLight.penumbra = 0.1;
        spotLight.decay = 2;
        spotLight.distance = 200;
        scene.add(spotLight);

        // Create Sun
        console.log('Creating sun...');
        const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
        const sunMaterial = new THREE.MeshBasicMaterial({ 
            color: 0xffff00,
            emissive: 0xffff00,
            emissiveIntensity: 1
        });
        const sun = new THREE.Mesh(sunGeometry, sunMaterial);
        scene.add(sun);

        // Create planets
        console.log('Creating planets...');
        const planets = [
            {
                name: 'Mercury',
                size: 0.4,
                distance: 8,
                speed: 0.04,  // Fastest orbit
                color: 0x888888,
                angle: 0,  // Start at 0 degrees
                fact: "Mercury is the smallest planet in our solar system and has the shortest year, completing an orbit around the Sun in just 88 Earth days!"
            },
            {
                name: 'Venus',
                size: 0.9,
                distance: 12,
                speed: 0.015,  // Second fastest
                color: 0xe39e1c,
                angle: Math.PI / 4,  // Start at 45 degrees
                fact: "Venus rotates in the opposite direction to most planets and has the hottest surface temperature of any planet in our solar system!"
            },
            {
                name: 'Earth',
                size: 1,
                distance: 16,
                speed: 0.01,  // Third fastest
                color: 0x2233ff,
                angle: Math.PI / 2,  // Start at 90 degrees
                fact: "Earth is the only planet not named after a Greek or Roman god, and it's the only known planet to harbor life!"
            },
            {
                name: 'Mars',
                size: 0.5,
                distance: 20,
                speed: 0.008,  // Fourth fastest
                color: 0xc1440e,
                angle: Math.PI * 3/4,  // Start at 135 degrees
                fact: "Mars has the largest dust storms in our solar system, sometimes covering the entire planet and lasting for months!"
            },
            {
                name: 'Jupiter',
                size: 2.5,
                distance: 28,
                speed: 0.002,  // Fifth fastest
                color: 0xd8ca9d,
                angle: Math.PI,  // Start at 180 degrees
                fact: "Jupiter's Great Red Spot is a storm that has been raging for at least 400 years and is large enough to fit three Earths inside it!"
            },
            {
                name: 'Saturn',
                size: 2.2,
                distance: 35,
                speed: 0.001,  // Sixth fastest
                color: 0xead6b8,
                angle: Math.PI * 5/4,  // Start at 225 degrees
                fact: "Saturn's rings are made up of ice particles, rocks, and dust, and they're only about 30 feet thick despite being 175,000 miles wide!"
            },
            {
                name: 'Uranus',
                size: 1.8,
                distance: 42,
                speed: 0.0007,  // Seventh fastest
                color: 0x5580aa,
                angle: Math.PI * 3/2,  // Start at 270 degrees
                fact: "Uranus rotates on its side, with its axis pointing nearly 90 degrees away from the 'up-down' axis of all the other planets!"
            },
            {
                name: 'Neptune',
                size: 1.8,
                distance: 48,
                speed: 0.0005,  // Slowest orbit
                color: 0x366896,
                angle: Math.PI * 7/4,  // Start at 315 degrees
                fact: "Neptune has the strongest winds in the solar system, reaching speeds of up to 1,200 miles per hour!"
            }
        ];

        const planetObjects = [];
        planets.forEach(planet => {
            // Create planet
            const geometry = new THREE.SphereGeometry(planet.size, 32, 32);
            const material = new THREE.MeshPhongMaterial({
                color: planet.color,
                shininess: 30,
                specular: 0x444444
            });
            const mesh = new THREE.Mesh(geometry, material);
            
            // Set initial position based on angle
            mesh.position.x = Math.cos(planet.angle) * planet.distance;
            mesh.position.z = Math.sin(planet.angle) * planet.distance;
            mesh.name = planet.name.toLowerCase();
            
            scene.add(mesh);
            planetObjects.push(mesh);
            planetSpeeds[planet.name.toLowerCase()] = planet.speed;
        });

        // Add OrbitControls
        const controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.minDistance = 10;
        controls.maxDistance = 500;
        controls.target.set(0, 0, 0);
        controls.update();

        // Create starfield
        console.log('Creating starfield...');
        const starGeometry = new THREE.BufferGeometry();
        const starMaterial = new THREE.PointsMaterial({
            color: 0xFFFFFF,
            size: 2.0,
            transparent: true,
            opacity: 1.0,
            sizeAttenuation: false,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        // Create stars in a cube around the scene
        const starVertices = [];
        for (let i = 0; i < 5000; i++) {
            const x = (Math.random() - 0.5) * 2000;
            const y = (Math.random() - 0.5) * 2000;
            const z = (Math.random() - 0.5) * 2000;
            starVertices.push(x, y, z);
        }

        starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);

        // Theme toggle functionality
        const themeBtn = document.getElementById('themeBtn');
        if (!themeBtn) {
            throw new Error('Theme toggle button not found!');
        }

        function toggleTheme() {
            isDarkMode = !isDarkMode;
            
            // Update scene background
            scene.background = isDarkMode ? new THREE.Color(0x000000) : new THREE.Color(0x87CEEB);
            
            // Update button text
            themeBtn.textContent = isDarkMode ? '🌙 Dark Mode' : '☀️ Light Mode';
            
            // Update controls background
            const speedControls = document.querySelector('.speed-controls');
            if (speedControls) {
                speedControls.style.background = isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.7)';
            }
            
            // Update text colors
            const labels = document.querySelectorAll('.speed-controls label, .speed-controls h3');
            labels.forEach(label => {
                label.style.color = isDarkMode ? '#fff' : '#000';
            });
            
            // Update star visibility
            stars.visible = isDarkMode;
        }

        // Add event listener for theme toggle
        themeBtn.addEventListener('click', toggleTheme);

        // Initialize theme
        toggleTheme();

        // Pause functionality
        const pauseBtn = document.getElementById('pauseBtn');

        function togglePause() {
            isPaused = !isPaused;
            pauseBtn.textContent = isPaused ? '▶️ Play' : '⏸️ Pause';
        }

        // Add event listener for pause button
        pauseBtn.addEventListener('click', togglePause);

        // Create info card element
        const infoCard = document.createElement('div');
        infoCard.className = 'planet-info';
        infoCard.style.display = 'none';
        document.body.appendChild(infoCard);

        // Function to show planet info
        function showPlanetInfo(planet) {
            const planetData = planets.find(p => p.name.toLowerCase() === planet.name.toLowerCase());
            if (planetData) {
                infoCard.innerHTML = `
                    <h3>${planetData.name}</h3>
                    <div class="info-content">
                        <p><strong>Distance from Sun:</strong> ${planetData.distance} AU</p>
                        <p><strong>Orbital Period:</strong> ${(1/planetData.speed).toFixed(0)} Earth days</p>
                        <p><strong>Fun Fact:</strong> ${planetData.fact}</p>
                    </div>
                `;
                infoCard.style.display = 'block';
            }
        }

        // Function to hide planet info
        function hidePlanetInfo() {
            infoCard.style.display = 'none';
        }

        // Add click event listener
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        // Function to smoothly move camera
        function moveCameraToTarget(targetPosition, targetLookAt) {
            if (!targetPosition || !targetLookAt) return;
            
            isTransitioning = true;
            const startPosition = camera.position.clone();
            const startLookAt = new THREE.Vector3(0, 0, 0);
            const duration = 1000;
            const startTime = Date.now();

            function animate() {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                const easeProgress = progress < 0.5 
                    ? 4 * progress * progress * progress 
                    : 1 - Math.pow(-2 * progress + 2, 3) / 2;

                camera.position.lerpVectors(startPosition, targetPosition, easeProgress);
                controls.target.lerpVectors(startLookAt, targetLookAt, easeProgress);
                controls.update();

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    isTransitioning = false;
                }
            }

            animate();
        }

        // Add click event listener
        window.addEventListener('click', (event) => {
            if (isTransitioning) return;

            mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(planetObjects);

            if (intersects.length > 0) {
                const clickedObject = intersects[0].object;
                if (clickedObject.name === 'sun') {
                    // Reset view when clicking the sun
                    moveCameraToTarget(
                        new THREE.Vector3(0, 30, 50),
                        new THREE.Vector3(0, 0, 0)
                    );
                    hidePlanetInfo();
                } else {
                    // Move camera to planet
                    const distance = 20;
                    const direction = new THREE.Vector3()
                        .subVectors(clickedObject.position, camera.position)
                        .normalize();
                    const targetPosition = new THREE.Vector3()
                        .copy(clickedObject.position)
                        .add(direction.multiplyScalar(distance));
                    
                    moveCameraToTarget(targetPosition, clickedObject.position);
                    showPlanetInfo(clickedObject);
                }
            } else {
                hidePlanetInfo();
            }
        });

        // Add hover effect
        planetObjects.forEach(planet => {
            planet.addEventListener('mouseover', () => {
                if (planet.material) {
                    planet.material.emissive.setHex(0x333333);
                }
            });

            planet.addEventListener('mouseout', () => {
                if (planet.material) {
                    planet.material.emissive.setHex(0x000000);
                }
            });
        });

        // Create speed controls for each planet
        const speedControlsContainer = document.getElementById('planetSpeedControls');
        if (speedControlsContainer) {
            planets.forEach(planet => {
                const controlDiv = document.createElement('div');
                controlDiv.className = 'planet-speed-control';
                
                const label = document.createElement('label');
                label.textContent = `${planet.name}: `;
                
                const slider = document.createElement('input');
                slider.type = 'range';
                slider.min = '0';
                slider.max = '200';
                slider.value = '100';
                slider.className = 'speed-slider';
                slider.id = `${planet.name.toLowerCase()}-speed`;
                
                const valueDisplay = document.createElement('span');
                valueDisplay.className = 'speed-value';
                valueDisplay.textContent = '100%';
                
                // Add event listener for slider
                slider.addEventListener('input', (e) => {
                    const speedMultiplier = parseInt(e.target.value) / 100;
                    planet.speed = planet.baseSpeed * speedMultiplier;
                    valueDisplay.textContent = `${e.target.value}%`;
                });
                
                controlDiv.appendChild(label);
                controlDiv.appendChild(slider);
                controlDiv.appendChild(valueDisplay);
                speedControlsContainer.appendChild(controlDiv);
            });
        }

        // Add styles for speed controls
        const style = document.createElement('style');
        style.textContent = `
            .planet-speed-control {
                margin: 10px 0;
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .speed-slider {
                width: 150px;
            }
            .speed-value {
                min-width: 50px;
                text-align: right;
            }
            .speed-controls {
                background: rgba(0, 0, 0, 0.7);
                padding: 15px;
                border-radius: 8px;
                margin-top: 10px;
            }
            .speed-controls h3 {
                margin: 0 0 10px 0;
                color: #fff;
            }
        `;
        document.head.appendChild(style);

        // Update planet definitions to include baseSpeed
        planets.forEach(planet => {
            planet.baseSpeed = planet.speed;
        });

        // Animation loop
        function animate() {
            requestAnimationFrame(animate);

            if (!isPaused) {
                // Update planet positions
                planets.forEach((planet, index) => {
                    const mesh = planetObjects[index];
                    if (!isPaused) {
                        planet.angle += planet.speed * speedMultiplier;
                    }
                    mesh.position.x = Math.cos(planet.angle) * planet.distance;
                    mesh.position.z = Math.sin(planet.angle) * planet.distance;
                    mesh.rotation.y += planet.speed * 2.0;
                });

                // Rotate sun (increased sun rotation speed)
                sun.rotation.y += 0.1;  // Increased from 0.02 to 0.1
            }

            // Update controls
            controls.update();

            // Render scene
            renderer.render(scene, camera);
        }

        // Start animation loop
        animate();

        // Handle window resize
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // Initialize dark mode
        document.body.classList.add('dark-mode');
        scene.background = new THREE.Color(0x000000);
        stars.visible = true;

        // Start animation
        console.log('Starting animation...');
        animate();
    } catch (error) {
        console.error('Error initializing solar system:', error);
        alert('Error: ' + error.message);
    }
}); 