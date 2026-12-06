# Scope

## What Busly is and what it is not

The scope of Busly is to pass messages between parts of the application that would otherwise not be able to communicate with each other. Busly is not a shared state solution. If you find yourself in a situation where you need to share large pieces of state between non-compatible parts of the application, you should consider revisiting your architecture.

## Architecture Decisions

Any consumer of the package should be aware of the following architecture decisions, as they become implicit part of the contract.

### Don't making the event processing logic responsible for validating payloads.

Busly checks the signature of the envelope, but it cannot check that the payload that application A sent is the same that application B is expecting.
We delegated this responsibility to the consumers, so they can decide how to validate the payload and the event bus logic remains lean and focused on the core functionality.
Consumers can decide later to extend adapters to validate the payloads, or hook validation logic onto their own event handlers.

### We treat busly events as untrusted data

The Bus is Frontend to Frontend communication, and, like any other code in the frontend, the bus itself, its events and payloads can be tampered with if the browser scope is compromised by a malicious script.

Any script that can read your application's memory can read the events and payloads.
Treat the events as untrusted data, and validating the payloads as much as you consider necessary.
Avoid sharing sensitive data through the bus, just like you would avoid storing it in localStorage or sessionStorage

